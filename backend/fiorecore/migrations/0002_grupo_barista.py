from django.db import migrations

GRUPO_BARISTA = 'barista'


def crear_grupo(apps, schema_editor):
    Group = apps.get_model('auth', 'Group')
    Group.objects.get_or_create(name=GRUPO_BARISTA)


def eliminar_grupo(apps, schema_editor):
    Group = apps.get_model('auth', 'Group')
    Group.objects.filter(name=GRUPO_BARISTA).delete()


class Migration(migrations.Migration):
    """Crea el grupo "barista", que define el rol del personal que prepara los pedidos."""

    dependencies = [
        ('auth', '0012_alter_user_first_name_max_length'),
        ('fiorecore', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(crear_grupo, eliminar_grupo),
    ]
