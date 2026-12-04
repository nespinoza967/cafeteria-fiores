from rest_framework.permissions import SAFE_METHODS, BasePermission


class EsEncargadoOSoloLectura(BasePermission):
    """Cualquier usuario autenticado puede leer (GET); solo el encargado (is_staff)
    puede crear, editar o eliminar. Un cliente o un barista que lo intenta recibe 403."""

    message = 'Solo el encargado puede modificar el catálogo.'

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.method in SAFE_METHODS or request.user.is_staff
