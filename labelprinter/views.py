from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from datetime import datetime
from zoneinfo import ZoneInfo
import json
import os                          
import datetime as dt             

from .models import RFIDTag, RFIDTagDetails, RFIDReader, RFIDItemTemp

# Finland timezone
finland_tz = ZoneInfo("Europe/Helsinki")

def get_next_barcode():
    """
    Return the next available barcode number as an integer.
    Starts from 1000 if there are no numeric barcodes yet.
    """
    existing_codes = RFIDItemTemp.objects.values_list("barcode", flat=True)
    numeric_codes = [int(code) for code in existing_codes if code and code.isdigit()]
    if numeric_codes:
        return max(numeric_codes) + 1
    return 1000

@csrf_exempt
def next_barcode(request):
    if request.method != "GET":
        return JsonResponse({"status": "error", "message": "GET required"}, status=405)

    try:
        barcode = str(get_next_barcode())
        return JsonResponse({
            "status": "success",
            "next_barcode": barcode,
        })
    except Exception as e:
        print("next_barcode ERROR:", repr(e))
        return JsonResponse({"status": "error", "message": str(e)}, status=500)

def index(request):
    """Render the main RFID dashboard."""
    next_barcode = get_next_barcode()
    return render(request, 'labelprinter/index.html', {
        "rfid_data": RFIDTag.objects.all(),
        "next_barcode": next_barcode,
    })


@csrf_exempt
def rfid_read(request):
    """Receive RFID data from Impinj reader."""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            reader_name = data.get("reader_name", "UnknownReader")
            mac_address = data.get("mac_address", "UnknownMAC")
            tag_reads = data.get("tag_reads", [])

            for tag in tag_reads:
                epc = tag.get("epc")
                if not epc:
                    continue  # guard against malformed posts

                antenna = tag.get("antennaPort", "UnknownAntenna")
                timestamp = tag.get("firstSeenTimestamp", datetime.now().isoformat())
                rssi = tag.get("peakRssi", None)
                is_heartbeat = tag.get("isHeartBeat", False)

                # Skip heartbeat-only messages
                if is_heartbeat:
                    continue

                # Convert UTC timestamp to Finland local time
                try:
                    utc_dt = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
                    local_dt = utc_dt.astimezone(finland_tz)
                except Exception:
                    local_dt = datetime.now(finland_tz)

                rfid_tag, _ = RFIDTag.objects.get_or_create(epc=epc)
                rfid_tag.count += 1
                rfid_tag.latest_timestamp = local_dt
                rfid_tag.save()

                # Store detail row
                RFIDTagDetails.objects.create(
                    rfid_tag=rfid_tag,
                    antenna=antenna,
                    reader_name=reader_name,
                    mac_address=mac_address,
                    rssi=rssi,
                    timestamp=local_dt
                )

                #print(
                #    f"Received EPC: {epc} | Reader: {reader_name} | "
                #    f"Antenna: {antenna} | RSSI: {rssi} | MAC: {mac_address} | "
                #    f"Local Time (Finland): {local_dt.strftime('%Y-%m-%d %H:%M:%S')}"
                #)

        except Exception as e:
            print("Error parsing JSON:", e)

        return JsonResponse({"status": "ok"})

    # For GET requests — return all stored EPC info (newest last)
    rfid_tags = RFIDTag.objects.order_by("latest_timestamp", "epc")
    data = {
        tag.epc: {
            "count": tag.count,
            "latest_timestamp": (
                tag.latest_timestamp.astimezone(finland_tz).isoformat()
                if tag.latest_timestamp else None
            ),
            "details": [
                {
                    "antenna": detail.antenna,
                    "reader_name": detail.reader_name,
                    "mac_address": detail.mac_address,
                    "rssi": detail.rssi,
                    "timestamp": detail.timestamp.astimezone(finland_tz).isoformat(),
                }
                for detail in tag.details.all()
            ]
        }
        for tag in rfid_tags
    }
    return JsonResponse(data)


@csrf_exempt
def connect(request):
    """Alias endpoint for Impinj Speedway Connect HTTP POST."""
    return rfid_read(request)


# ---------- Save item form to rfid_items_temp ----------
@csrf_exempt
def save_item(request):
    """
    Always save a row into rfid_items_temp, even if EPC/barcode are missing/bad.
    Falls back to non-NULL placeholders to satisfy DB constraints.
    """
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        epc = (request.POST.get("epc") or "").strip() or "UNKNOWN_EPC"
        # TL 20.11.
        #barcode = (request.POST.get("barcode") or "").strip() or "N/A" 
        # Always generate the barcode on the server to avoid duplicates.
        # Ignore what the browser sends in "barcode".
        barcode = str(get_next_barcode())


        item_name = request.POST.get("item_name") or None
        project_name = request.POST.get("project_name") or None
        responsible_person = request.POST.get("responsible") or None
        organization = request.POST.get("organization") or None
        storage_location = request.POST.get("storage_location") or None

        # TL 20.11.
        # Determine the next available barcode number
        """ if not barcode_input or not barcode_input.isdigit():
            # Get all existing barcode values from the temp table
            existing_codes = RFIDItemTemp.objects.values_list('barcode', flat=True)
            # Filter out non-numeric codes and convert to integers
            numeric_codes = []
            for code in existing_codes:
                if code.isdigit():
                    numeric_codes.append(int(code))
            # Find the highest numeric code, if any, and increment it
            if numeric_codes:
                next_number = max(numeric_codes) + 1
            else:
                next_number = 1000  # start from 1000 if none exist:contentReference[oaicite:9]{index=9}
            barcode = str(next_number)
        else:
            # If a numeric barcode was provided, use it if it's not already used; otherwise override
            barcode = barcode_input
            if RFIDItemTemp.objects.filter(barcode=barcode).exists():
                # If by chance this number exists, pick the next highest to avoid duplicate
                existing_codes = RFIDItemTemp.objects.values_list('barcode', flat=True)
                numeric_codes = [int(code) for code in existing_codes if code.isdigit()]
                barcode = str((max(numeric_codes) + 1) if numeric_codes else 1000) """


        # Only store filename (no path)
        image = request.POST.get("image_filename") or None
        if image:
            image = os.path.basename(image)

        raw_checkby = (request.POST.get("checkby_date") or "").strip()
        checkby_date = None
        if raw_checkby:
            try:
                checkby_date = dt.date.fromisoformat(raw_checkby)
            except ValueError:
                checkby_date = None

        rec = RFIDItemTemp.objects.create(
            epc=epc,
            barcode=barcode,
            item_name=item_name,
            project_name=project_name,
            responsible_person=responsible_person,
            organization=organization,
            storage_location=storage_location,
            checkby_date=checkby_date,
            image=image,
        )
        return JsonResponse({"status": "success", "id": rec.id})
    except Exception as e:
        print("save_item ERROR:", repr(e))
        return JsonResponse({"status": "error", "message": str(e)}, status=500)

