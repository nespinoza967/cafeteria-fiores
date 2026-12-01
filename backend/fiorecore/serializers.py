from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Categoria, Producto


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
