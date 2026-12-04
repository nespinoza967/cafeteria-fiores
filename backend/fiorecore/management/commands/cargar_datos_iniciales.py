from django.contrib.auth.models import User
from django.core.management import call_command
from django.core.management.base import BaseCommand

from fiorecore.models import Producto


class Command(BaseCommand):
    help = (
        'Carga los datos de prueba solo si la base está vacía y crea el usuario barista '
        'si todavía no existe (seguro de ejecutar en cada despliegue).'
    )

    def handle(self, *args, **options):
        if Producto.objects.exists():
            self.stdout.write('La base ya tiene datos; no se cargan los datos de prueba.')
        else:
            call_command('loaddata', 'datos_prueba')
            self.stdout.write(self.style.SUCCESS('Datos de prueba cargados.'))

        # Va aparte para que también se cree en una base que ya tenía datos
        # (por ejemplo, la de Render, cargada antes de que existiera el rol barista)
        if User.objects.filter(username='barista').exists():
            self.stdout.write('El usuario barista ya existe.')
        else:
            call_command('loaddata', 'usuario_barista')
            self.stdout.write(self.style.SUCCESS('Usuario barista creado.'))
