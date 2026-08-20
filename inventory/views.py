from django.utils import timezone
from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import InventoryItem, StockTransaction
from .serializers import InventoryItemSerializer, StockTransactionSerializer, RestockSerializer


class InventoryItemViewSet(viewsets.ModelViewSet):
    """
    CRUD for inventory items.
    Includes:
    - GET /api/inventory/alerts/ — items below minimum threshold
    - POST /api/inventory/{id}/restock/ — add stock and create a transaction log
    - GET /api/inventory/transactions/ — full transaction history
    """

    queryset = InventoryItem.objects.all()
    serializer_class = InventoryItemSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'supplier']
    ordering_fields = ['name', 'quantity_in_stock', 'updated_at']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'alerts']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        low_stock = self.request.query_params.get('low_stock')
        if low_stock and low_stock.lower() == 'true':
            # Filter items at or below minimum threshold using DB comparison
            from django.db.models import F
            queryset = queryset.filter(quantity_in_stock__lte=F('minimum_threshold'))
        return queryset

    @extend_schema(description='Return all inventory items below their minimum threshold.')
    @action(detail=False, methods=['get'], url_path='alerts')
    def alerts(self, request):
        from django.db.models import F
        low_items = InventoryItem.objects.filter(
            quantity_in_stock__lte=F('minimum_threshold')
        )
        serializer = InventoryItemSerializer(low_items, many=True)
        return Response({
            'count': low_items.count(),
            'items': serializer.data,
        })

    @extend_schema(
        request=RestockSerializer,
        responses=InventoryItemSerializer,
        description='Add stock to an inventory item and log the transaction.',
    )
    @action(detail=True, methods=['post'], url_path='restock')
    def restock(self, request, pk=None):
        item = self.get_object()
        serializer = RestockSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        quantity = serializer.validated_data['quantity']
        note = serializer.validated_data.get('note', '')

        item.quantity_in_stock += quantity
        item.last_restocked = timezone.now()
        item.save(update_fields=['quantity_in_stock', 'last_restocked'])

        StockTransaction.objects.create(
            item=item,
            transaction_type=StockTransaction.TransactionType.RESTOCK,
            quantity=quantity,
            note=note,
            created_by=request.user,
        )

        return Response(InventoryItemSerializer(item).data)

    @extend_schema(description='View full stock transaction history across all items.')
    @action(detail=False, methods=['get'], url_path='transactions')
    def transactions(self, request):
        qs = StockTransaction.objects.select_related('item', 'created_by').all()
        item_id = request.query_params.get('item')
        if item_id:
            qs = qs.filter(item_id=item_id)
        serializer = StockTransactionSerializer(qs[:100], many=True)
        return Response(serializer.data)
