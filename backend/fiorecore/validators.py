import re

from django.core.exceptions import ValidationError

# Mismas reglas que muestra la pantalla de registro en React (frontend/src/utils/contrasena.js)
MAYUSCULA = re.compile(r'[A-ZÁÉÍÓÚÑÜ]')
NUMERO = re.compile(r'\d')
ESPECIAL = re.compile(r'[^A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9\s]')
LARGO_MINIMO = 8


class ContrasenaSeguraValidator:
    """Exige al menos 8 caracteres, 1 mayúscula, 1 número y 1 carácter especial.
    Se registra en AUTH_PASSWORD_VALIDATORS, así que aplica en el registro de la API
    y también al cambiar contraseñas desde Django Admin."""

    def validate(self, password, user=None):
        errores = []
        if len(password) < LARGO_MINIMO:
            errores.append(f'La contraseña debe tener al menos {LARGO_MINIMO} caracteres.')
        if not MAYUSCULA.search(password):
            errores.append('La contraseña debe tener al menos una letra mayúscula.')
        if not NUMERO.search(password):
            errores.append('La contraseña debe tener al menos un número.')
        if not ESPECIAL.search(password):
            errores.append('La contraseña debe tener al menos un carácter especial (por ejemplo ! @ # $ %).')
        if errores:
            raise ValidationError(errores, code='contrasena_debil')

    def get_help_text(self):
        return 'Mínimo 8 caracteres, con al menos una mayúscula, un número y un carácter especial.'
