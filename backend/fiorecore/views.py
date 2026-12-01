from rest_framework.decorators import api_view
from rest_framework.response import Response

from .serializers import UsuarioSerializer


@api_view(['GET'])
def me(request):
    """GET /api/me/ · devuelve el usuario del token y su rol."""
    return Response(UsuarioSerializer(request.user).data)
