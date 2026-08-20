from django.contrib import admin
from .models import Table


@admin.register(Table)
class TableAdmin(admin.ModelAdmin):
    list_display = ['number', 'capacity', 'status', 'location', 'updated_at']
    list_filter = ['status', 'location']
    list_editable = ['status']
    search_fields = ['number', 'location']
