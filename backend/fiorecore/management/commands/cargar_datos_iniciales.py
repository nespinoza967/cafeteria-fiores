from django.core.management import call_command
from django.core.management.base import BaseCommand

from fiorecore.models import Producto


class Command(BaseCommand):
    help = 'Carga los datos de prueba solo si la base está vacía (seguro de ejecutar en cada despliegue).'

    def handle(self, *args, **options):
        if Producto.objects.exists():
            self.stdout.write('La base ya tiene datos; no se cargan los datos de prueba.')
            return
        call_command('loaddata', 'datos_prueba')
        self.stdout.write(self.style.SUCCESS('Datos de prueba cargados.'))
