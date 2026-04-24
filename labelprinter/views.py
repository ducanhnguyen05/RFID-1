from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import json
import os
import datetime as dt

from .models import (
    RFIDTag,
    RFIDTagDetails,
    RFIDItemTemp,
    BarcodeReservation,
    Organization,
    StorageLocation,
    Item,
    PhysicalRFIDTag,
    ItemTagAssignment,
    TagBindingSession,
)

# Finland timezone
finland_tz = ZoneInfo("Europe/Helsinki")

def storage_locations(request):
    if request.method != "GET":
        return JsonResponse({"status": "error", "message": "GET required"}, status=405)

    try:
        rows = StorageLocation.objects.filter(
            show_in_dropdown=True
        ).order_by("name").values(
            "storage_location_id", "name"
        )

        return JsonResponse({
            "status": "success",
            "storage_locations": [
                {
                    "id": row["storage_location_id"],
                    "name": row["name"],
                }
                for row in rows
            ],
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


def epc_is_blocked_for_new_session(epc, current_session_id=None):
    epc = (epc or "").strip()
    if not epc:
        return False

    # 1. Already finalized as a real physical tag
    if PhysicalRFIDTag.objects.filter(epc=epc).exists():
        return True

    # 2. Already finalized in a saved session
    saved_qs = TagBindingSession.objects.filter(
        status=TagBindingSession.Status.SAVED
    ).filter(
        Q(confirmed_epc=epc) | Q(candidate_epc=epc)
    )

    if current_session_id is not None:
        saved_qs = saved_qs.exclude(session_id=current_session_id)

    if saved_qs.exists():
        return True

    # 3. Already being used by another active session
    active_qs = TagBindingSession.objects.filter(
        status__in=[
            TagBindingSession.Status.PRINTED,
            TagBindingSession.Status.EPC_CAPTURED,
        ]
    ).filter(
        Q(candidate_epc=epc) | Q(confirmed_epc=epc)
    )

    if current_session_id is not None:
        active_qs = active_qs.exclude(session_id=current_session_id)

    if active_qs.exists():
        return True

    return False

def parse_request_data(request):
    if request.content_type and "application/json" in request.content_type:
        try:
            return json.loads(request.body or "{}")
        except json.JSONDecodeError:
            return {}
    return request.POST


def peek_next_barcode():
    """
    Preview only.
    Real reservation happens in start_binding_session().
    """
    last_reservation = BarcodeReservation.objects.order_by("-id").first()
    if last_reservation:
        return str(last_reservation.id + 1)
    return "1030"


def reserve_barcode_number():
    reservation = BarcodeReservation.objects.create()
    return str(reservation.id)


def parse_checkby_date(raw_value):
    raw_value = (raw_value or "").strip()
    if not raw_value:
        return None
    try:
        return dt.date.fromisoformat(raw_value)
    except ValueError:
        return None


def resolve_organization(name):
    name = (name or "").strip()
    if not name:
        return None

    now = timezone.now()
    obj, _ = Organization.objects.get_or_create(
        name=name,
        defaults={
            "address": None,
            "created_at": now,
            "updated_at": now,
        },
    )
    return obj


def resolve_storage_location(name):
    name = (name or "").strip()
    if not name:
        return None

    obj, _ = StorageLocation.objects.get_or_create(
        name=name,
        defaults={
            "description": None,
            "show_in_dropdown": False,
        },
    )
    return obj


def session_to_dict(session):
    return {
        "session_id": session.session_id,
        "barcode_number": session.barcode_number,
        "status": session.status,
        "label_purpose": session.label_purpose,
        "display_name": session.display_name,
        "description": session.description,
        "primary_responsible_person": session.primary_responsible_person,
        "secondary_responsible_person": session.secondary_responsible_person,
        "organization": session.organization.name if session.organization else None,
        "storage_location": session.storage_location.name if session.storage_location else None,
        "check_by_date": session.check_by_date.isoformat() if session.check_by_date else None,
        "printed_by": session.printed_by,
        "printed_at": session.printed_at.isoformat() if session.printed_at else None,
        "expires_at": session.expires_at.isoformat() if session.expires_at else None,
        "candidate_epc": session.candidate_epc,
        "candidate_read_count": session.candidate_read_count,
        "candidate_best_rssi": session.candidate_best_rssi,
        "confirmed_epc": session.confirmed_epc,
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "updated_at": session.updated_at.isoformat() if session.updated_at else None,
    }


def update_active_session_candidate(epc, rssi):
    """
    Update the latest active printed session with a candidate EPC.

    Rules:
    - ignore EPC already finalized in rfid_tags
    - ignore EPC already used by a saved session
    - ignore EPC already used by another active session
    - only allow repeated reads for the current session itself
    """
    now = timezone.now()

    # Find the current active session first
    session = (
        TagBindingSession.objects
        .filter(status__in=[
            TagBindingSession.Status.PRINTED,
            TagBindingSession.Status.EPC_CAPTURED,
        ])
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .order_by("-printed_at", "-created_at")
        .first()
    )

    if not session:
        return

    # Block EPC if already used elsewhere
    if epc_is_blocked_for_new_session(epc, current_session_id=session.session_id):
        print("IGNORED EPC ALREADY USED:", epc, "FOR SESSION", session.session_id)
        return

    fields_to_update = []

    # No candidate yet -> take it
    if not session.candidate_epc:
        session.candidate_epc = epc
        session.candidate_read_count = 1
        session.candidate_best_rssi = rssi
        session.status = TagBindingSession.Status.EPC_CAPTURED
        fields_to_update.extend([
            "candidate_epc",
            "candidate_read_count",
            "candidate_best_rssi",
            "status",
            "updated_at",
        ])

    # Same EPC again -> count it and improve RSSI if stronger
    elif session.candidate_epc == epc:
        session.candidate_read_count += 1

        if rssi is not None and (
            session.candidate_best_rssi is None or rssi > session.candidate_best_rssi
        ):
            session.candidate_best_rssi = rssi
            fields_to_update.append("candidate_best_rssi")

        fields_to_update.extend([
            "candidate_read_count",
            "updated_at",
        ])

    # Different EPC -> only replace if stronger/equal than current candidate
    else:
        current_best = session.candidate_best_rssi
        should_replace = (
            current_best is None or
            (rssi is not None and rssi >= current_best)
        )

        if should_replace:
            session.candidate_epc = epc
            session.candidate_read_count = 1
            session.candidate_best_rssi = rssi
            session.status = TagBindingSession.Status.EPC_CAPTURED
            fields_to_update.extend([
                "candidate_epc",
                "candidate_read_count",
                "candidate_best_rssi",
                "status",
                "updated_at",
            ])

    if fields_to_update:
        session.save(update_fields=fields_to_update)

@csrf_exempt
def next_barcode(request):
    if request.method != "GET":
        return JsonResponse({"status": "error", "message": "GET required"}, status=405)

    try:
        return JsonResponse({
            "status": "success",
            "next_barcode": peek_next_barcode(),
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


def index(request):
    return render(request, "labelprinter/index.html", {
        "rfid_data": RFIDTag.objects.all(),
        "next_barcode": peek_next_barcode(),
    })

def react_ui(request):
    return render(request, "labelprinter/react_index.html", {
        "next_barcode": peek_next_barcode(),
    })

@csrf_exempt
def start_binding_session(request):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        data = parse_request_data(request)

        barcode_number = reserve_barcode_number()
        item_name = (data.get("item_name") or "").strip()
        project_name = (data.get("project_name") or "").strip()
        responsible = (data.get("responsible") or "").strip()
        secondary_responsible_person = (data.get("secondary_responsible_person") or "").strip() or None
        description = (data.get("description") or "").strip() or None
        organization_name = (data.get("organization") or "").strip()
        storage_name = (data.get("storage_location") or "").strip()
        image_filename = data.get("image_filename") or None
        printed_by = (data.get("printed_by") or "").strip() or None

        if image_filename:
            image_filename = os.path.basename(image_filename)

        label_purpose = "project" if project_name else "general"
        display_name = item_name or project_name or f"Item {barcode_number}"
        if not description and project_name:
            description = project_name
        check_by_date = parse_checkby_date(data.get("checkby_date"))

        org = resolve_organization(organization_name)
        storage_location = resolve_storage_location(storage_name)

        session = TagBindingSession.objects.create(
            barcode_number=barcode_number,
            label_purpose=label_purpose,
            display_name=display_name,
            description=description,
            primary_responsible_person=responsible,
            secondary_responsible_person=secondary_responsible_person,
            storage_location=storage_location,
            organization=org,
            check_by_date=check_by_date,
            printed_by=printed_by,
            status=TagBindingSession.Status.CREATED,
            expires_at=timezone.now() + timedelta(minutes=15),
        )

        return JsonResponse({
            "status": "success",
            "session": session_to_dict(session),
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


@csrf_exempt
def mark_binding_session_printed(request, session_id):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        session = get_object_or_404(TagBindingSession, pk=session_id)

        if session.status in [
            TagBindingSession.Status.SAVED,
            TagBindingSession.Status.CANCELLED,
            TagBindingSession.Status.EXPIRED,
        ]:
            return JsonResponse({
                "status": "error",
                "message": f"Cannot print session in status '{session.status}'",
            }, status=400)

        data = parse_request_data(request)
        printed_by = (data.get("printed_by") or "").strip() or session.printed_by

        session.printed_at = timezone.now()
        session.printed_by = printed_by
        session.status = TagBindingSession.Status.PRINTED
        session.expires_at = timezone.now() + timedelta(minutes=15)
        session.save(update_fields=["printed_at", "printed_by", "status", "expires_at", "updated_at"])

        return JsonResponse({
            "status": "success",
            "session": session_to_dict(session),
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)
        print("SESSION MARKED PRINTED:", session.session_id, session.status, session.printed_at)


@csrf_exempt
def get_binding_session(request, session_id):
    if request.method != "GET":
        return JsonResponse({"status": "error", "message": "GET required"}, status=405)

    try:
        session = get_object_or_404(TagBindingSession, pk=session_id)

        if (
            session.expires_at
            and session.expires_at < timezone.now()
            and session.status not in [
                TagBindingSession.Status.SAVED,
                TagBindingSession.Status.CANCELLED,
                TagBindingSession.Status.EXPIRED,
            ]
        ):
            session.status = TagBindingSession.Status.EXPIRED
            session.save(update_fields=["status", "updated_at"])

        return JsonResponse({
            "status": "success",
            "session": session_to_dict(session),
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


@csrf_exempt
def cancel_binding_session(request, session_id):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        session = get_object_or_404(TagBindingSession, pk=session_id)

        if session.status == TagBindingSession.Status.SAVED:
            return JsonResponse({
                "status": "error",
                "message": "Saved session cannot be cancelled",
            }, status=400)

        session.status = TagBindingSession.Status.CANCELLED
        session.save(update_fields=["status", "updated_at"])

        return JsonResponse({
            "status": "success",
            "session": session_to_dict(session),
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


@csrf_exempt
def confirm_binding_session(request, session_id):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        data = parse_request_data(request)
        session = get_object_or_404(TagBindingSession, pk=session_id)

        if session.status == TagBindingSession.Status.SAVED:
            return JsonResponse({
                "status": "success",
                "message": "Session already saved",
                "session": session_to_dict(session),
            })

        epc = (
            (data.get("epc") or "").strip()
            or (session.confirmed_epc or "").strip()
            or (session.candidate_epc or "").strip()
        )

        if not epc:
            return JsonResponse({
                "status": "error",
                "message": "No EPC available to confirm",
            }, status=400)

        if epc_is_blocked_for_new_session(epc, current_session_id=session.session_id):
            return JsonResponse({
                "status": "error",
                "message": f"EPC '{epc}' is already used and cannot be assigned again",
            }, status=400)

        with transaction.atomic():
            item = Item.objects.create(
                organization=session.organization,
                label_purpose=session.label_purpose,
                display_name=session.display_name,
                description=session.description,
                primary_responsible_person=session.primary_responsible_person,
                secondary_responsible_person=session.secondary_responsible_person,
                storage_location=session.storage_location,
                check_by_date=session.check_by_date,
                status=Item.Status.ACTIVE,
            )

            tag = PhysicalRFIDTag.objects.create(
                epc=epc,
                barcode_number=session.barcode_number,
                status=PhysicalRFIDTag.Status.ACTIVE,
                printed_at=session.printed_at,
                printed_by=session.printed_by,
            )

            assignment = ItemTagAssignment.objects.create(
                item=item,
                tag=tag,
            )

            session.confirmed_epc = epc
            session.status = TagBindingSession.Status.SAVED
            session.save(update_fields=["confirmed_epc", "status", "updated_at"])

        return JsonResponse({
            "status": "success",
            "message": "Binding session confirmed",
            "session": session_to_dict(session),
            "item_id": item.item_id,
            "tag_id": tag.tag_id,
            "assignment_id": assignment.assignment_id,
        })
    except Exception as e:
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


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
                    continue

                antenna = tag.get("antennaPort", "UnknownAntenna")
                timestamp = tag.get("firstSeenTimestamp", datetime.now().isoformat())
                rssi = tag.get("peakRssi", None)
                is_heartbeat = tag.get("isHeartBeat", False)

                if is_heartbeat:
                    continue

                try:
                    utc_dt = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
                    local_dt = utc_dt.astimezone(finland_tz)
                except Exception:
                    local_dt = datetime.now(finland_tz)

                rfid_tag, _ = RFIDTag.objects.get_or_create(epc=epc)
                rfid_tag.count += 1
                rfid_tag.latest_timestamp = local_dt
                rfid_tag.save()

                RFIDTagDetails.objects.create(
                    rfid_tag=rfid_tag,
                    antenna=antenna,
                    reader_name=reader_name,
                    mac_address=mac_address,
                    rssi=rssi,
                    timestamp=local_dt
                )
                print("RFID POST READ:", epc, rssi, local_dt)

                update_active_session_candidate(epc=epc, rssi=rssi)

        except Exception as e:
            print("Error parsing JSON:", e)

        return JsonResponse({"status": "ok"})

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
    return rfid_read(request)


# Old fallback save into rfid_items_temp
@csrf_exempt
def save_item(request):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "POST required"}, status=405)

    try:
        epc = (request.POST.get("epc") or "").strip() or "UNKNOWN_EPC"
        barcode = str(peek_next_barcode())

        item_name = request.POST.get("item_name") or None
        project_name = request.POST.get("project_name") or None
        responsible_person = request.POST.get("responsible") or None
        organization = request.POST.get("organization") or None
        storage_location = request.POST.get("storage_location") or None

        image = request.POST.get("image_filename") or None
        if image:
            image = os.path.basename(image)

        checkby_date = parse_checkby_date(request.POST.get("checkby_date"))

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