"""Roles del sistema.

- encargado: usuario con is_staff (administra el catálogo y los pedidos).
- barista: usuario del grupo "barista" (sin is_staff); solo prepara los pedidos.
- cliente: cualquier otro usuario.

El barista no tiene is_staff a propósito: así no entra a Django Admin y el
permiso del catálogo (EsEncargadoOSoloLectura) le responde 403 igual que a un cliente.
"""

ENCARGADO = 'encargado'
BARISTA = 'barista'
CLIENTE = 'cliente'

GRUPO_BARISTA = 'barista'


def es_barista(usuario):
    # Se recorre groups.all() (y no .filter()) para aprovechar el prefetch_related
    # cuando se listan muchos pedidos con su cliente
    return any(grupo.name == GRUPO_BARISTA for grupo in usuario.groups.all())


def obtener_rol(usuario):
    if usuario.is_staff:
        return ENCARGADO
    if es_barista(usuario):
        return BARISTA
    return CLIENTE


def gestiona_pedidos(usuario):
    """Encargado y barista ven los pedidos del día y avanzan su estado."""
    return obtener_rol(usuario) in (ENCARGADO, BARISTA)


def ve_catalogo_completo(usuario):
    """Encargado y barista ven todo el catálogo (también lo no disponible y las
    categorías inactivas). Solo el encargado lo modifica: el barista lo ve en modo lectura."""
    return obtener_rol(usuario) in (ENCARGADO, BARISTA)
