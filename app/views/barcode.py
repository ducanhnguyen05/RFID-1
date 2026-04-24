from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from app.services.barcode_service import get_next_barcode

class NextBarcodeView(APIView):
    def get(self, request):
        barcode = get_next_barcode()
        return Response({"barcode": barcode}, status=status.HTTP_200_OK)