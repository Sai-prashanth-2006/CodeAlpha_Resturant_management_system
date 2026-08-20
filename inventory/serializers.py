from rest_framework import serializers
from .models import InventoryItem, StockTransaction


class StockTransactionSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.name', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = StockTransaction
        fields = [
            'id', 'item', 'item_name', 'transaction_type',
            'quantity', 'note', 'created_by', 'created_by_username', 'created_at',
        ]
        read_only_fields = ['created_at', 'created_by']


class InventoryItemSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.BooleanField(read_only=True)
    stock_value = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    recent_transactions = StockTransactionSerializer(
        source='transactions', many=True, read_only=True
    )

    class Meta:
        model = InventoryItem
        fields = [
            'id', 'name', 'unit', 'quantity_in_stock', 'minimum_threshold',
            'cost_per_unit', 'supplier', 'last_restocked',
            'is_low_stock', 'stock_value', 'recent_transactions',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class RestockSerializer(serializers.Serializer):
    """Used for the /restock/ action endpoint."""
    from decimal import Decimal as _Decimal
    quantity = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=_Decimal('0.01'))
    note = serializers.CharField(required=False, allow_blank=True, default='')
