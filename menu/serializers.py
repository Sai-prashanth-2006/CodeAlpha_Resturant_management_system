from rest_framework import serializers
from .models import Category, MenuItem


class CategorySerializer(serializers.ModelSerializer):
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'item_count', 'created_at']

    def get_item_count(self, obj):
        return obj.menu_items.filter(is_available=True).count()


class MenuItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            'id', 'category', 'category_name', 'name', 'description',
            'price', 'is_available', 'image', 'preparation_time_minutes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class MenuItemWriteSerializer(serializers.ModelSerializer):
    """Used for create/update operations."""

    class Meta:
        model = MenuItem
        fields = [
            'category', 'name', 'description', 'price',
            'is_available', 'image', 'preparation_time_minutes',
        ]
