from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

# Las rutas de la API se registran aquí y quedan bajo el prefijo /api/
router = DefaultRouter()
router.register('categorias', views.CategoriaViewSet, basename='categoria')
router.register('productos', views.ProductoViewSet, basename='producto')
router.register('pedidos', views.PedidoViewSet, basename='pedido')

urlpatterns = [
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/registro/', views.RegistroView.as_view(), name='registro'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='refresh'),
    path('me/', views.me, name='me'),
    *router.urls,
]
