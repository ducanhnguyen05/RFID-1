from django.db import models

class BarcodeCounter(models.Model):
    current_value = models.BigIntegerField(default=0)

    class Meta:
        db_table = "barcode_counter"
        managed = False