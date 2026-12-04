from datetime import datetime, time, timedelta

from django.contrib.auth import password_validation
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Categoria, DetallePedido, Pedido, Producto
from .roles import obtener_rol


class UsuarioSerializer(serializers.ModelSerializer):
    """Usuario conectado con su rol: encargado (is_staff), barista (grupo "barista") o cliente."""

    rol = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'rol']

    def get_rol(self, usuario):
        return obtener_rol(usuario)


# ---------------------------------------------------------------- Cuentas

class LoginSerializer(TokenObtainPairSerializer):
    """Permite iniciar sesión con el usuario o con el correo.
    Si lo escrito tiene '@', se busca el usuario dueño de ese correo."""

    def validate(self, attrs):
        identificador = attrs.get(self.username_field, '').strip()
        if '@' in identificador:
            usuario = User.objects.filter(email__iexact=identificador).first()
            if usuario:
                identificador = usuario.username
        attrs[self.username_field] = identificador
        return super().validate(attrs)


class RegistroSerializer(serializers.Serializer):
    """Crea una cuenta de cliente. El correo pasa a ser también el nombre de usuario.

    La contraseña se valida con AUTH_PASSWORD_VALIDATORS (8 caracteres, mayúscula,
    número, carácter especial, no parecida a los datos ni común) y se guarda
    cifrada con set_password(): en la base solo queda el hash, nunca el texto."""

    first_name = serializers.CharField(max_length=150, error_messages={'blank': 'Ingresa tu nombre.'})
    last_name = serializers.CharField(max_length=150, error_messages={'blank': 'Ingresa tu apellido.'})
    email = serializers.EmailField(
        max_length=150,
        error_messages={'invalid': 'Ingresa un correo válido.', 'blank': 'Ingresa tu correo.'},
    )
    password = serializers.CharField(write_only=True, trim_whitespace=False, error_messages={'blank': 'Ingresa una contraseña.'})
    password2 = serializers.CharField(write_only=True, trim_whitespace=False, error_messages={'blank': 'Repite la contraseña.'})

    def validate_email(self, email):
        email = email.strip().lower()
        if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=email).exists():
            raise serializers.ValidationError('Ya existe una cuenta con este correo.')
        return email

    def validate(self, datos):
        if datos['password'] != datos['password2']:
            raise serializers.ValidationError({'password2': 'Las contraseñas no coinciden.'})
        # Usuario temporal (sin guardar) para comparar la contraseña con su nombre y correo
        candidato = User(
            username=datos['email'], email=datos['email'],
            first_name=datos['first_name'], last_name=datos['last_name'],
        )
        try:
            password_validation.validate_password(datos['password'], user=candidato)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': list(error.messages)})
        return datos

    def create(self, datos):
        # create_user llama a set_password: guarda el hash PBKDF2, no la contraseña.
        # is_staff queda en False: desde el registro solo se crean clientes.
        return User.objects.create_user(
            username=datos['email'],
            email=datos['email'],
            password=datos['password'],
            first_name=datos['first_name'].strip(),
            last_name=datos['last_name'].strip(),
        )

    def to_representation(self, usuario):
        tokens = RefreshToken.for_user(usuario)
        return {
            'usuario': UsuarioSerializer(usuario).data,
            'access': str(tokens.access_token),
            'refresh': str(tokens),
        }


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
