from django.db import transaction
from django.db.models import F, ProtectedError, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Categoria, Pedido, Producto
from .permissions import EsEncargadoOSoloLectura
from .roles import gestiona_pedidos, ve_catalogo_completo
from .serializers import (
    CategoriaSerializer,
    CrearPedidoSerializer,
    LoginSerializer,
    PedidoSerializer,
    ProductoSerializer,
    RegistroSerializer,
    UsuarioSerializer,
)


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/ · entrega los tokens JWT. Acepta usuario o correo.
    Limita los intentos por IP (ver DEFAULT_THROTTLE_RATES['login']) para frenar
    a quien intente adivinar contraseñas probando muchas veces: responde 429."""

    serializer_class = LoginSerializer
    throttle_scope = 'login'


class RegistroView(APIView):
    """POST /api/auth/registro/ · crea una cuenta de cliente y la deja con sesión iniciada.
    Público (sin token) y con límite de intentos para evitar la creación masiva de cuentas."""

    permission_classes = [AllowAny]
    authentication_classes = []  # un token viejo o inválido en la cabecera no debe dar 401 aquí
    throttle_scope = 'registro'

    def post(self, request):
        serializer = RegistroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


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
    """/api/categorias/ · el cliente solo ve las categorías activas;
    encargado y barista las ven todas (el barista solo en modo lectura)."""

    serializer_class = CategoriaSerializer
    permission_classes = [EsEncargadoOSoloLectura]
    mensaje_protegido = 'No se puede eliminar la categoría porque tiene productos asociados.'

    def get_queryset(self):
        categorias = Categoria.objects.all()
        if not ve_catalogo_completo(self.request.user):
            categorias = categorias.filter(activa=True)
        return categorias


class ProductoViewSet(EliminarProtegidoMixin, viewsets.ModelViewSet):
    """/api/productos/ · parámetros de consulta:
    ?search=texto (nombre o código) · ?categoria=id · ?disponible=true|false

    El cliente solo ve productos disponibles de categorías activas
    (los agotados sí aparecen, marcados con agotado=true). Encargado y barista
    ven el catálogo completo; el barista no puede modificarlo (403)."""

    serializer_class = ProductoSerializer
    permission_classes = [EsEncargadoOSoloLectura]
    mensaje_protegido = 'No se puede eliminar el producto porque figura en uno o más pedidos.'

    def get_queryset(self):
        productos = Producto.objects.select_related('categoria')
        if not ve_catalogo_completo(self.request.user):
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


class PedidoViewSet(viewsets.ModelViewSet):
    """/api/pedidos/

    - Cliente: ve solo sus pedidos (uno ajeno responde 404), los crea y cancela los Pendientes.
    - Encargado y barista: ven los pedidos del día (?estado=PENDIENTE...) y los avanzan en orden.
    ?fecha=todas permite ver también días anteriores."""

    serializer_class = PedidoSerializer
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        usuario = self.request.user
        pedidos = Pedido.objects.select_related('cliente').prefetch_related('detalles__producto', 'cliente__groups')
        if gestiona_pedidos(usuario):
            if self.request.query_params.get('fecha') != 'todas':
                pedidos = pedidos.filter(fecha__date=timezone.localdate())
        else:
            # Filtrar por dueño hace que un pedido ajeno simplemente "no exista" (404)
            pedidos = pedidos.filter(cliente=usuario)

        estado = self.request.query_params.get('estado')
        if estado:
            pedidos = pedidos.filter(estado=estado.upper())
        return pedidos

    def create(self, request, *args, **kwargs):
        if gestiona_pedidos(request.user):
            raise PermissionDenied('Solo los clientes pueden crear pedidos.')
        entrada = CrearPedidoSerializer(data=request.data, context={'request': request})
        entrada.is_valid(raise_exception=True)
        pedido = entrada.save()
        return Response(PedidoSerializer(pedido).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def cancelar(self, request, pk=None):
        """POST /api/pedidos/{id}/cancelar/ · solo el dueño y solo si está Pendiente; repone el stock."""
        if gestiona_pedidos(request.user):
            raise PermissionDenied('Solo el cliente puede cancelar su pedido.')
        with transaction.atomic():
            pedido = Pedido.objects.select_for_update().get(pk=self.get_object().pk)
            if pedido.estado != Pedido.PENDIENTE:
                return Response(
                    {'detail': 'Solo se puede cancelar un pedido en estado Pendiente.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for detalle in pedido.detalles.all():
                Producto.objects.filter(pk=detalle.producto_id).update(stock=F('stock') + detalle.cantidad)
            pedido.estado = Pedido.CANCELADO
            pedido.save(update_fields=['estado'])
        return Response(PedidoSerializer(pedido).data)

    @action(detail=True, methods=['post'])
    def avanzar(self, request, pk=None):
        """POST /api/pedidos/{id}/avanzar/ · solo encargado y barista; pasa al estado siguiente
        (Pendiente → En preparación → Listo → Entregado), sin saltar ni retroceder."""
        if not gestiona_pedidos(request.user):
            raise PermissionDenied('Solo el encargado o el barista pueden cambiar el estado de un pedido.')
        with transaction.atomic():
            pedido = Pedido.objects.select_for_update().get(pk=self.get_object().pk)
            siguiente = Pedido.SIGUIENTE_ESTADO.get(pedido.estado)
            if siguiente is None:
                return Response(
                    {'detail': f'Un pedido {pedido.get_estado_display()} no puede avanzar de estado.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            pedido.estado = siguiente
            pedido.save(update_fields=['estado'])
        return Response(PedidoSerializer(pedido).data)
