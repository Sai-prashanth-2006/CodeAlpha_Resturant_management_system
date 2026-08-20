from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, OpenApiParameter

from .models import Category, MenuItem
from .serializers import CategorySerializer, MenuItemSerializer, MenuItemWriteSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    """
    CRUD for menu categories.
    List/Retrieve: any authenticated user.
    Create/Update/Delete: admin only.
    """

    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]


class MenuItemViewSet(viewsets.ModelViewSet):
    """
    CRUD for menu items.
    List/Retrieve: any authenticated user.
    Create/Update/Delete: admin only.
    Supports filtering by category and availability.
    """

    queryset = MenuItem.objects.select_related('category').all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description', 'category__name']
    ordering_fields = ['price', 'name', 'created_at']
    ordering = ['name']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return MenuItemWriteSerializer
        return MenuItemSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        category_id = self.request.query_params.get('category')
        available = self.request.query_params.get('available')
        if category_id:
            queryset = queryset.filter(category_id=category_id)
        if available is not None:
            queryset = queryset.filter(is_available=available.lower() == 'true')
        return queryset

    @extend_schema(description='List all available menu items grouped by category.')
    @action(detail=False, methods=['get'], url_path='available')
    def available_items(self, request):
        """Return only available items, grouped by category."""
        items = self.get_queryset().filter(is_available=True)
        serializer = MenuItemSerializer(items, many=True)
        return Response(serializer.data)
