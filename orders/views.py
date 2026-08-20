from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import Order, OrderItem
from .serializers import (
    OrderSerializer,
    OrderCreateSerializer,
    OrderStatusSerializer,
    OrderItemSerializer,
)


class OrderViewSet(viewsets.ModelViewSet):
    """
    Full lifecycle management of restaurant orders.

    - POST /api/orders/          — place a new order with nested items
    - GET  /api/orders/          — list orders (filterable by table, status, date)
    - PATCH /api/orders/{id}/status/ — advance order status
    - GET /api/orders/{id}/items/    — list items for an order
    """

    queryset = Order.objects.select_related('table', 'created_by').prefetch_related('items__menu_item').all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['table__number', 'status']
    ordering_fields = ['created_at', 'total_amount', 'status']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return OrderCreateSerializer
        if self.action == 'update_status':
            return OrderStatusSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create', 'items']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        status = self.request.query_params.get('status')
        table_id = self.request.query_params.get('table')
        date = self.request.query_params.get('date')
        if status:
            queryset = queryset.filter(status=status)
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        if date:
            queryset = queryset.filter(created_at__date=date)
        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @extend_schema(
        request=OrderStatusSerializer,
        responses=OrderSerializer,
        description='Update the status of an order (e.g. pending → preparing → served → paid).',
    )
    @action(detail=True, methods=['patch'], url_path='status', permission_classes=[permissions.IsAuthenticated])
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(OrderSerializer(order).data)

    @extend_schema(description='List all items for a specific order.')
    @action(detail=True, methods=['get'], url_path='items', permission_classes=[permissions.IsAuthenticated])
    def items(self, request, pk=None):
        order = self.get_object()
        serializer = OrderItemSerializer(order.items.all(), many=True)
        return Response(serializer.data)
