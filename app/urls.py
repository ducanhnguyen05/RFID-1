from django.urls import path
from app.views.barcodes import NextBarcodeView

urlpatterns = [
    path("api/barcodes/next/", NextBarcodeView.as_view()),
]