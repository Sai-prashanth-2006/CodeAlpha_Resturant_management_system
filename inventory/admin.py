from django.contrib import admin
from .models import InventoryItem, StockTransaction


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'quantity_in_stock', 'unit', 'minimum_threshold',
        'is_low_stock', 'supplier', 'last_restocked',
    ]
    list_filter = ['unit', 'supplier']
    search_fields = ['name', 'supplier']
    readonly_fields = ['created_at', 'updated_at', 'last_restocked']

    @admin.display(boolean=True, description='Low Stock?')
    def is_low_stock(self, obj):
        return obj.is_low_stock


@admin.register(StockTransaction)
class StockTransactionAdmin(admin.ModelAdmin):
    list_display = ['item', 'transaction_type', 'quantity', 'created_by', 'created_at']
    list_filter = ['transaction_type', 'created_at']
    search_fields = ['item__name', 'note']
    readonly_fields = ['created_at']
