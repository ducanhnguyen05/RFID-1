from rest_framework import serializers

class NextBarcodeResponseSerializer(serializers.Serializer):
    barcode = serializers.CharField()