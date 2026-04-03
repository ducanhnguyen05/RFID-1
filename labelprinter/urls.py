from django.urls import path
from .views import index, rfid_read, connect, save_item  

urlpatterns = [
    path("", index, name="label_index"),
    path("rfid/read/", rfid_read, name="rfid_read"),
    path("rfid/connect/", connect, name="rfid_connect"),
    path("rfid/save/", save_item, name="rfid_save"), 
]
