from django.urls import path
from .views import (
    index,
    react_ui,
    next_barcode,
    rfid_read,
    connect,
    save_item,
    start_binding_session,
    mark_binding_session_printed,
    get_binding_session,
    cancel_binding_session,
    confirm_binding_session,
    storage_locations,
)

urlpatterns = [
    path("", index, name="label_index"),
    path("new-ui/", react_ui, name="react_ui"),

    path("rfid/next-barcode/", next_barcode, name="next_barcode"),
    path("rfid/read/", rfid_read, name="rfid_read"),
    path("rfid/connect/", connect, name="rfid_connect"),
    path("rfid/storage-locations/", storage_locations, name="storage_locations"),

    path("rfid/session/start/", start_binding_session, name="start_binding_session"),
    path("rfid/session/<int:session_id>/", get_binding_session, name="get_binding_session"),
    path("rfid/session/<int:session_id>/printed/", mark_binding_session_printed, name="mark_binding_session_printed"),
    path("rfid/session/<int:session_id>/confirm/", confirm_binding_session, name="confirm_binding_session"),
    path("rfid/session/<int:session_id>/cancel/", cancel_binding_session, name="cancel_binding_session"),

    path("rfid/save/", save_item, name="rfid_save"),  # old fallback
]