# labelprinter/migrations/0004_barcodereservation.py (example name)
# Tommi added this 17.11.2025 -> for fixing barcode number starting index
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [
        ('labelprinter', '0003_rfiditemtemp'),  # existing migration in your repo
    ]
    operations = [
        migrations.CreateModel(
            name='BarcodeReservation',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
        ),
        migrations.RunSQL(
            sql="ALTER TABLE labelprinter_barcodereservation AUTO_INCREMENT = 1030;",
            reverse_sql="ALTER TABLE labelprinter_barcodereservation AUTO_INCREMENT = 1;"
        ),
    ]
