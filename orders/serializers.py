from rest_framework import serializers
from .models import Order, OrderItem
from menu.models import MenuItem


class OrderItemSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source='menu_item.name', read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id', 'menu_item', 'menu_item_name',
            'quantity', 'unit_price', 'subtotal', 'special_instructions',
        ]
        read_only_fields = ['unit_price']


class OrderItemCreateSerializer(serializers.ModelSerializer):
    """Used when creating order items (nested in OrderCreateSerializer)."""

    class Meta:
        model = OrderItem
        fields = ['menu_item', 'quantity', 'special_instructions']

    def validate_menu_item(self, value):
        if not value.is_available:
            raise serializers.ValidationError(
                f'"{value.name}" is currently not available.'
            )
        return value


class OrderSerializer(serializers.ModelSerializer):
    """Read serializer with full nested items."""
    items = OrderItemSerializer(many=True, read_only=True)
    table_number = serializers.IntegerField(source='table.number', read_only=True, allow_null=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'table', 'table_number', 'status',
            'notes', 'total_amount', 'items',
            'created_by', 'created_by_username',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['total_amount', 'created_at', 'updated_at', 'created_by']


class OrderCreateSerializer(serializers.ModelSerializer):
    """
    Write serializer that accepts nested items for order creation.
    Validates that at least one item is provided.
    """
    items = OrderItemCreateSerializer(many=True, write_only=True)

    class Meta:
        model = Order
        fields = ['table', 'notes', 'items']

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('An order must have at least one item.')
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        order = Order.objects.create(**validated_data)
        for item_data in items_data:
            OrderItem.objects.create(order=order, **item_data)
        order.refresh_from_db()
        return order


class OrderStatusSerializer(serializers.ModelSerializer):
    """Lightweight serializer for status-only updates."""

    class Meta:
        model = Order
        fields = ['status']
