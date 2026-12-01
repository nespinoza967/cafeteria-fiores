from django.db.models import ProtectedError, Q
from rest_framework import status, viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Categoria, Producto
from .permissions import EsEncargadoOSoloLectura
from .serializers import CategoriaSerializer, ProductoSerializer, UsuarioSerializer


@api_view(['GET'])
def me(request):
    """GET /api/me/ · devuelve el usuario del token y su rol."""
    return Response(UsuarioSerializer(request.user).data)


class EliminarProtegidoMixin:
    """Si la base de datos impide eliminar (on_delete=PROTECT), responde 409
    con un mensaje claro en vez de fallar con 500."""

    mensaje_protegido = 'No se puede eliminar este registro.'

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({'detail': self.mensaje_protegido}, status=status.HTTP_409_CONFLICT)


def valor_booleano(texto):
    """Convierte ?param=true/false/1/0 en True/False; None si no viene o no se entiende."""
    if texto is None:
        return None
    texto = texto.lower()
    if texto in ('true', '1', 'si', 'sí'):
        return True
    if texto in ('false', '0', 'no'):
        return False
    return None


class CategoriaViewSet(EliminarProtegidoMixin, viewsets.ModelViewSet):
    """/api/categorias/ · el cliente solo ve las categorías activas."""

    serializer_class = CategoriaSerializer
    permission_classes = [EsEncargadoOSoloLectura]
    mensaje_protegido = 'No se puede eliminar la categoría porque tiene productos asociados.'

    def get_queryset(self):
        categorias = Categoria.objects.all()
        if not self.request.user.is_staff:
            categorias = categorias.filter(activa=True)
        return categorias


class ProductoViewSet(EliminarProtegidoMixin, viewsets.ModelViewSet):
    """/api/productos/ · parámetros de consulta:
    ?search=texto (nombre o código) · ?categoria=id · ?disponible=true|false

    El cliente solo ve productos disponibles de categorías activas
    (los agotados sí aparecen, marcados con agotado=true)."""

    serializer_class = ProductoSerializer
    permission_classes = [EsEncargadoOSoloLectura]
    mensaje_protegido = 'No se puede eliminar el producto porque figura en uno o más pedidos.'

    def get_queryset(self):
        productos = Producto.objects.select_related('categoria')
        if not self.request.user.is_staff:
            productos = productos.filter(disponible=True, categoria__activa=True)

        # El ORM envía estos valores como parámetros: no hay riesgo de inyección SQL
        params = self.request.query_params
        busqueda = params.get('search', '').strip()
        if busqueda:
            productos = productos.filter(Q(nombre__icontains=busqueda) | Q(codigo__icontains=busqueda))

        categoria = params.get('categoria')
        if categoria and categoria.isdigit():
            productos = productos.filter(categoria_id=int(categoria))

        disponible = valor_booleano(params.get('disponible'))
        if disponible is not None:
            productos = productos.filter(disponible=disponible)

        return productos
