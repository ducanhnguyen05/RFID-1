from django.db import transaction
from app.models.barcode import BarcodeCounter

def get_next_barcode():
    with transaction.atomic():
        counter = BarcodeCounter.objects.select_for_update().get(pk=1)
        counter.current_value += 1
        counter.save(update_fields=["current_value"])
        return str(counter.current_value)