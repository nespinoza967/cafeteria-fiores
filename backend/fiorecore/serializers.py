from django.contrib.auth.models import User
from rest_framework import serializers


class UsuarioSerializer(serializers.ModelSerializer):
    """Usuario conectado con su rol: encargado (is_staff) o cliente."""

    rol = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'rol']

    def get_rol(self, usuario):
        return 'encargado' if usuario.is_staff else 'cliente'
