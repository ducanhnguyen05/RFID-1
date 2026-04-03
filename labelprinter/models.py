from django.db import models


class RFIDTag(models.Model):
    epc = models.CharField(max_length=255, unique=True)
    count = models.IntegerField(default=0)
    latest_timestamp = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"RFID {self.epc}"


class RFIDTagDetails(models.Model):
    rfid_tag = models.ForeignKey(
        RFIDTag,
        related_name="details",
        on_delete=models.CASCADE
    )
    antenna = models.CharField(max_length=50)
    reader_name = models.CharField(max_length=255)
    mac_address = models.CharField(max_length=255)
    rssi = models.FloatField(null=True, blank=True)
    timestamp = models.DateTimeField()

    def __str__(self):
        return f"Detail for {self.rfid_tag.epc} at {self.timestamp}"


class RFIDReader(models.Model):
    name = models.CharField(max_length=255)
    mac_address = models.CharField(max_length=255)

    def __str__(self):
        return self.name


# Matches existing MariaDB table: rfid_items_temp
class RFIDItemTemp(models.Model):
    id = models.AutoField(primary_key=True)
    epc = models.CharField(max_length=128)              
    barcode = models.CharField(max_length=120)          
    item_name = models.CharField(max_length=160, null=True, blank=True)
    project_name = models.CharField(max_length=160, null=True, blank=True)
    responsible_person = models.CharField(max_length=120, null=True, blank=True)
    organization = models.CharField(max_length=120, null=True, blank=True)
    storage_location = models.CharField(max_length=120, null=True, blank=True)
    checkby_date = models.DateField(null=True, blank=True)
    image = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        managed = False                
        db_table = "rfid_items_temp"   # Use this exact table name in MySQL

    def __str__(self):
        return f"{self.item_name or 'Item'} ({self.epc})"
