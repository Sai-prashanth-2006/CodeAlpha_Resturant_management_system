from rest_framework import serializers
from .models import Table


class TableSerializer(serializers.ModelSerializer):
    is_available = serializers.BooleanField(read_only=True)

    class Meta:
        model = Table
        fields = [
            'id', 'number', 'capacity', 'status', 'is_available',
            'location', 'notes', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class TableStatusSerializer(serializers.ModelSerializer):
    """Lightweight serializer just for updating table status."""

    class Meta:
        model = Table
        fields = ['status']
