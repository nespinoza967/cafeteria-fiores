from datetime import time, timedelta
from io import StringIO

from django.contrib.auth.models import Group, User
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Categoria, Pedido, Producto


class RolBaristaTests(TestCase):
    """Rol barista: ve y avanza los pedidos del día como el encargado,
    pero no puede modificar el catálogo (403, igual que un cliente)."""

    @classmethod
    def setUpTestData(cls):
        cls.encargado = User.objects.create_user('encargado', password='x', is_staff=True)
        cls.cliente = User.objects.create_user('cliente1', password='x')
        cls.barista = User.objects.create_user('barista', password='x')
        # El grupo lo crea la migración 0002_grupo_barista
        cls.barista.groups.add(Group.objects.get(name='barista'))

        cls.categoria = Categoria.objects.create(nombre='Bebidas calientes')
        cls.producto = Producto.objects.create(
            categoria=cls.categoria, codigo='CAF-001', nombre='Café', precio=1500, stock=20,
        )
        cls.pedido_hoy = Pedido.objects.create(cliente=cls.cliente, hora_retiro=time(10, 30), total=1500)
        cls.pedido_ayer = Pedido.objects.create(cliente=cls.cliente, hora_retiro=time(11, 0), total=1500)
        # fecha usa auto_now_add: se cambia con update() para simular un pedido de ayer
        Pedido.objects.filter(pk=cls.pedido_ayer.pk).update(fecha=timezone.now() - timedelta(days=1))

    def cliente_api(self, usuario):
        api = APIClient()
        api.force_authenticate(usuario)
        return api

    # 1. /api/me/

    def test_me_devuelve_rol_de_cada_usuario(self):
        for usuario, rol in [(self.barista, 'barista'), (self.encargado, 'encargado'), (self.cliente, 'cliente')]:
            with self.subTest(rol=rol):
                respuesta = self.cliente_api(usuario).get('/api/me/')
                self.assertEqual(respuesta.status_code, 200)
                self.assertEqual(respuesta.data['rol'], rol)

    def test_barista_no_es_staff(self):
        # Sin is_staff no entra a Django Admin ni administra el catálogo
        self.assertFalse(self.barista.is_staff)

    # 2. Pedidos

    def test_barista_ve_solo_los_pedidos_del_dia(self):
        respuesta = self.cliente_api(self.barista).get('/api/pedidos/')
        self.assertEqual(respuesta.status_code, 200)
        ids = [p['id'] for p in respuesta.data['results']]
        self.assertEqual(ids, [self.pedido_hoy.pk])

    def test_barista_ve_pedidos_de_cualquier_cliente_y_filtra_por_estado(self):
        api = self.cliente_api(self.barista)
        self.assertEqual(api.get(f'/api/pedidos/{self.pedido_hoy.pk}/').status_code, 200)
        self.assertEqual(api.get('/api/pedidos/?estado=pendiente').data['count'], 1)
        self.assertEqual(api.get('/api/pedidos/?estado=listo').data['count'], 0)
        self.assertEqual(api.get('/api/pedidos/?fecha=todas').data['count'], 2)

    def test_barista_avanza_el_pedido_hasta_entregado(self):
        api = self.cliente_api(self.barista)
        url = f'/api/pedidos/{self.pedido_hoy.pk}/avanzar/'
        for esperado in ['EN_PREPARACION', 'LISTO', 'ENTREGADO']:
            respuesta = api.post(url)
            self.assertEqual(respuesta.status_code, 200)
            self.assertEqual(respuesta.data['estado'], esperado)
        # Un pedido Entregado ya no avanza
        self.assertEqual(api.post(url).status_code, 400)

    def test_encargado_sigue_avanzando_pedidos(self):
        respuesta = self.cliente_api(self.encargado).post(f'/api/pedidos/{self.pedido_hoy.pk}/avanzar/')
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.data['estado'], 'EN_PREPARACION')

    def test_cliente_no_puede_avanzar_pedidos(self):
        respuesta = self.cliente_api(self.cliente).post(f'/api/pedidos/{self.pedido_hoy.pk}/avanzar/')
        self.assertEqual(respuesta.status_code, 403)

    def test_barista_no_crea_ni_cancela_pedidos(self):
        api = self.cliente_api(self.barista)
        crear = api.post(
            '/api/pedidos/',
            {'hora_retiro': '12:00', 'items': [{'producto': self.producto.pk, 'cantidad': 1}]},
            format='json',
        )
        self.assertEqual(crear.status_code, 403)
        self.assertEqual(api.post(f'/api/pedidos/{self.pedido_hoy.pk}/cancelar/').status_code, 403)

    # 3. Catálogo: solo lectura

    def test_barista_puede_leer_el_catalogo(self):
        api = self.cliente_api(self.barista)
        self.assertEqual(api.get('/api/categorias/').status_code, 200)
        self.assertEqual(api.get('/api/productos/').status_code, 200)

    def test_barista_ve_el_catalogo_completo_como_el_encargado(self):
        # Lo no disponible y las categorías inactivas: el barista los ve, el cliente no
        inactiva = Categoria.objects.create(nombre='Temporada', activa=False)
        Producto.objects.create(
            categoria=self.categoria, codigo='CAF-002', nombre='Té', precio=1200, stock=5, disponible=False,
        )
        Producto.objects.create(categoria=inactiva, codigo='CAF-003', nombre='Ponche', precio=1800, stock=5)
        for usuario, productos, categorias in [
            (self.barista, 3, 2), (self.encargado, 3, 2), (self.cliente, 1, 1),
        ]:
            with self.subTest(usuario=usuario.username):
                api = self.cliente_api(usuario)
                self.assertEqual(api.get('/api/productos/').data['count'], productos)
                self.assertEqual(api.get('/api/categorias/').data['count'], categorias)
        self.assertEqual(self.cliente_api(self.barista).get('/api/productos/?disponible=false').data['count'], 1)

    def test_barista_no_modifica_categorias(self):
        api = self.cliente_api(self.barista)
        url = f'/api/categorias/{self.categoria.pk}/'
        self.assertEqual(api.post('/api/categorias/', {'nombre': 'Nueva'}).status_code, 403)
        self.assertEqual(api.put(url, {'nombre': 'Otra', 'activa': True}).status_code, 403)
        self.assertEqual(api.patch(url, {'nombre': 'Otra'}).status_code, 403)
        self.assertEqual(api.delete(url).status_code, 403)
        self.assertTrue(Categoria.objects.filter(pk=self.categoria.pk, nombre='Bebidas calientes').exists())
        self.assertFalse(Categoria.objects.filter(nombre='Nueva').exists())

    def test_barista_no_modifica_productos(self):
        api = self.cliente_api(self.barista)
        url = f'/api/productos/{self.producto.pk}/'
        nuevo = {
            'codigo': 'CAF-099', 'nombre': 'Nuevo', 'categoria': self.categoria.pk,
            'precio': 1000, 'stock': 5, 'disponible': True,
        }
        self.assertEqual(api.post('/api/productos/', nuevo).status_code, 403)
        self.assertEqual(api.put(url, nuevo).status_code, 403)
        self.assertEqual(api.patch(url, {'precio': 2000}).status_code, 403)
        self.assertEqual(api.delete(url).status_code, 403)
        self.producto.refresh_from_db()
        self.assertEqual(self.producto.precio, 1500)
        self.assertFalse(Producto.objects.filter(codigo='CAF-099').exists())

    def test_cliente_tambien_recibe_403_en_el_catalogo(self):
        respuesta = self.cliente_api(self.cliente).post('/api/categorias/', {'nombre': 'Nueva'})
        self.assertEqual(respuesta.status_code, 403)


class CargarDatosInicialesTests(TestCase):
    """El comando del despliegue crea al barista en una base vacía y también en una que ya tenía datos."""

    def comprobar_barista(self):
        barista = User.objects.get(username='barista')
        self.assertTrue(barista.check_password('Barista123!'))
        self.assertTrue(barista.groups.filter(name='barista').exists())
        self.assertFalse(barista.is_staff)

    def test_base_vacia(self):
        call_command('cargar_datos_iniciales', stdout=StringIO())
        self.assertEqual(User.objects.count(), 4)
        self.comprobar_barista()

    def test_base_con_datos_previos_y_sin_duplicar(self):
        call_command('loaddata', 'datos_prueba', verbosity=0)
        call_command('cargar_datos_iniciales', stdout=StringIO())
        call_command('cargar_datos_iniciales', stdout=StringIO())
        self.assertEqual(User.objects.filter(username='barista').count(), 1)
        self.comprobar_barista()
