from datetime import datetime, time, timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .models import Categoria, DetallePedido, Pedido, Producto


class UsuarioSerializer(serializers.ModelSerializer):
    """Usuario conectado con su rol: encargado (is_staff) o cliente."""

    rol = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'rol']

    def get_rol(self, usuario):
        return 'encargado' if usuario.is_staff else 'cliente'


class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'descripcion', 'activa']


class ProductoSerializer(serializers.ModelSerializer):
    # Las validaciones del modelo (CAF-000, precio $100-$20.000, stock >= 0)
    # se aplican aquí y los errores salen en JSON por campo.
    categoria_nombre = serializers.CharField(source='categoria.nombre', read_only=True)
    agotado = serializers.SerializerMethodField()

    class Meta:
        model = Producto
        fields = [
            'id', 'codigo', 'nombre', 'categoria', 'categoria_nombre',
            'precio', 'stock', 'disponible', 'agotado', 'creado',
        ]
        read_only_fields = ['creado']
        # DRF convierte los MinValue/MaxValue del modelo en min_value/max_value
        # con su propio mensaje; aquí se dejan mensajes claros en español
        extra_kwargs = {
            'precio': {'error_messages': {
                'min_value': 'El precio mínimo es $100.',
                'max_value': 'El precio máximo es $20.000.',
            }},
            'stock': {'error_messages': {'min_value': 'El stock no puede ser negativo.'}},
            'codigo': {'error_messages': {'unique': 'Ya existe un producto con este código.'}},
        }

    def get_agotado(self, producto):
        return producto.stock == 0


# ---------------------------------------------------------------- Pedidos

MAX_UNIDADES = 10
HORA_APERTURA = time(8, 0)
HORA_CIERRE = time(18, 0)
ANTICIPACION = timedelta(minutes=20)


class DetallePedidoSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_codigo = serializers.CharField(source='producto.codigo', read_only=True)

    class Meta:
        model = DetallePedido
        fields = ['id', 'producto', 'producto_codigo', 'producto_nombre', 'cantidad', 'precio_unitario', 'subtotal']


class PedidoSerializer(serializers.ModelSerializer):
    """Lectura de un pedido con su detalle."""

    cliente = UsuarioSerializer(read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    detalles = DetallePedidoSerializer(many=True, read_only=True)
    siguiente_estado = serializers.SerializerMethodField()

    class Meta:
        model = Pedido
        fields = [
            'id', 'cliente', 'fecha', 'hora_retiro', 'estado', 'estado_display',
            'siguiente_estado', 'total', 'observacion', 'detalles',
        ]

    def get_siguiente_estado(self, pedido):
        return Pedido.SIGUIENTE_ESTADO.get(pedido.estado)


class ItemPedidoSerializer(serializers.Serializer):
    producto = serializers.PrimaryKeyRelatedField(queryset=Producto.objects.all())
    cantidad = serializers.IntegerField(
        min_value=1,
        error_messages={'min_value': 'La cantidad debe ser al menos 1.'},
    )


class CrearPedidoSerializer(serializers.Serializer):
    """Entrada para crear un pedido:
    {"hora_retiro": "10:30", "observacion": "...", "items": [{"producto": 1, "cantidad": 2}]}"""

    hora_retiro = serializers.TimeField()
    observacion = serializers.CharField(required=False, allow_blank=True, default='')
    items = ItemPedidoSerializer(many=True)

    def validate_hora_retiro(self, hora):
        if not (HORA_APERTURA <= hora <= HORA_CIERRE):
            raise serializers.ValidationError('La hora de retiro debe estar entre las 08:00 y las 18:00.')
        ahora = timezone.localtime()
        retiro = timezone.make_aware(datetime.combine(ahora.date(), hora))
        if retiro < ahora + ANTICIPACION:
            minimo = (ahora + ANTICIPACION).strftime('%H:%M')
            raise serializers.ValidationError(
                f'La hora de retiro debe ser al menos 20 minutos después de la hora actual (desde las {minimo}).'
            )
        return hora

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError('El pedido debe tener al menos un producto.')
        ids = [item['producto'].id for item in items]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError('Un producto no puede repetirse en el pedido; ajusta su cantidad.')
        if sum(item['cantidad'] for item in items) > MAX_UNIDADES:
            raise serializers.ValidationError(f'Un pedido no puede tener más de {MAX_UNIDADES} unidades en total.')
        return items

    def create(self, validated_data):
        """Confirmación todo o nada: dentro de una transacción se bloquean las filas
        de los productos, se revisa el stock de todos y, si alguno falla, no se guarda nada."""
        items = validated_data['items']
        with transaction.atomic():
            ids = [item['producto'].id for item in items]
            productos = {p.id: p for p in Producto.objects.select_for_update().select_related('categoria').filter(id__in=ids)}

            errores = []
            for item in items:
                producto = productos[item['producto'].id]
                if not producto.disponible or not producto.categoria.activa:
                    errores.append(f'{producto.nombre} no está disponible.')
                elif producto.stock < item['cantidad']:
                    errores.append(
                        f'{producto.nombre}: stock insuficiente (pediste {item["cantidad"]}, quedan {producto.stock}).'
                    )
            if errores:
                raise serializers.ValidationError({'items': errores})

            pedido = Pedido.objects.create(
                cliente=self.context['request'].user,
                hora_retiro=validated_data['hora_retiro'],
                observacion=validated_data.get('observacion', ''),
            )
            total = 0
            for item in items:
                producto = productos[item['producto'].id]
                detalle = DetallePedido.objects.create(
                    pedido=pedido,
                    producto=producto,
                    cantidad=item['cantidad'],
                    precio_unitario=producto.precio,  # precio vigente al confirmar
                )
                total += detalle.subtotal
                producto.stock -= item['cantidad']
                producto.save(update_fields=['stock'])
            pedido.total = total
            pedido.save(update_fields=['total'])
        return pedido
