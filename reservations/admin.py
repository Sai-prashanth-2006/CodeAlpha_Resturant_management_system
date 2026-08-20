from django.contrib import admin
from .models import Reservation


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = [
        'customer_name', 'table', 'party_size',
        'reservation_date', 'reservation_time', 'status', 'created_at',
    ]
    list_filter = ['status', 'reservation_date']
    search_fields = ['customer_name', 'customer_phone', 'customer_email']
    list_editable = ['status']
    date_hierarchy = 'reservation_date'
