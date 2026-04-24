from django.db import models


# -----------------------------
# Existing live reader/log models
# Keep these for now
# -----------------------------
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
        db_table = "rfid_items_temp"

    def __str__(self):
        return f"{self.item_name or 'Item'} ({self.epc})"


# Existing migration 0004 already created this table
class BarcodeReservation(models.Model):
    id = models.AutoField(primary_key=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"BarcodeReservation #{self.id}"


# -----------------------------
# New final workflow models
# -----------------------------
class Organization(models.Model):
    org_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=120, unique=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        db_table = "organizations"
        managed = False

    def __str__(self):
        return self.name


class StorageLocation(models.Model):
    storage_location_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True, null=True)
    show_in_dropdown = models.BooleanField(default=False)

    class Meta:
        db_table = "storage_location"
        managed = False

    def __str__(self):
        return self.name


class Item(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        MISSING = "missing", "Missing"
        ARCHIVED = "archived", "Archived"

    item_id = models.AutoField(primary_key=True)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="org_id",
        related_name="items",
    )
    label_purpose = models.CharField(max_length=50, blank=True, default="")
    display_name = models.CharField(max_length=160)
    description = models.TextField(blank=True, null=True)
    primary_responsible_person = models.CharField(max_length=120, blank=True, default="")
    secondary_responsible_person = models.CharField(max_length=120, blank=True, null=True)
    storage_location = models.ForeignKey(
        StorageLocation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="storage_location_id",
        related_name="items",
    )
    check_by_date = models.DateField(blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = "items"


    def __str__(self):
        return self.display_name


class PhysicalRFIDTag(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        RETIRED = "retired", "Retired"
        DAMAGED = "damaged", "Damaged"

    tag_id = models.AutoField(primary_key=True)
    epc = models.CharField(max_length=255, unique=True)
    barcode_number = models.CharField(max_length=120, unique=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    retired_at = models.DateTimeField(blank=True, null=True)
    printed_at = models.DateTimeField(blank=True, null=True)
    printed_by = models.CharField(max_length=120, blank=True, null=True)

    class Meta:
        db_table = "rfid_tags"


    def __str__(self):
        return f"{self.epc} / {self.barcode_number}"


class ItemTagAssignment(models.Model):
    assignment_id = models.AutoField(primary_key=True)
    item = models.ForeignKey(
        Item,
        on_delete=models.CASCADE,
        db_column="item_id",
        related_name="tag_assignments",
    )
    tag = models.ForeignKey(
        PhysicalRFIDTag,
        on_delete=models.CASCADE,
        db_column="tag_id",
        related_name="item_assignments",
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    unassigned_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = "items_tag_assignments"

    def __str__(self):
        return f"Item {self.item_id} <-> Tag {self.tag_id}"


class TagBindingSession(models.Model):
    class Status(models.TextChoices):
        CREATED = "created", "Created"
        PRINTED = "printed", "Printed"
        EPC_CAPTURED = "epc_captured", "EPC Captured"
        SAVED = "saved", "Saved"
        CANCELLED = "cancelled", "Cancelled"
        EXPIRED = "expired", "Expired"

    session_id = models.AutoField(primary_key=True)
    barcode_number = models.CharField(max_length=120, unique=True)

    label_purpose = models.CharField(max_length=50, blank=True, default="")
    display_name = models.CharField(max_length=160)
    description = models.TextField(blank=True, null=True)
    primary_responsible_person = models.CharField(max_length=120, blank=True, default="")
    secondary_responsible_person = models.CharField(max_length=120, blank=True, null=True)

    storage_location = models.ForeignKey(
        StorageLocation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="storage_location_id",
        related_name="binding_sessions",
    )
    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="org_id",
        related_name="binding_sessions",
    )

    check_by_date = models.DateField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    printed_by = models.CharField(max_length=120, blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CREATED,
    )
    printed_at = models.DateTimeField(blank=True, null=True)
    expires_at = models.DateTimeField(blank=True, null=True)

    candidate_epc = models.CharField(max_length=255, blank=True, null=True)
    candidate_read_count = models.IntegerField(default=0)
    candidate_best_rssi = models.FloatField(blank=True, null=True)
    confirmed_epc = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = "tag_binding_sessions"

    def __str__(self):
        return f"Session {self.session_id} / {self.barcode_number}"



class RFIDReader(models.Model):
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255)
    mac_address = models.CharField(max_length=255)

    class Meta:
        db_table = "readers"
        managed = False