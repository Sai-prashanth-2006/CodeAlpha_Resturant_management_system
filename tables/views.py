from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import Table
from .serializers import TableSerializer, TableStatusSerializer


class TableViewSet(viewsets.ModelViewSet):
    """
    CRUD for restaurant tables.
    - GET /api/tables/          — list all tables
    - GET /api/tables/available/ — list only available tables
    - PATCH /api/tables/{id}/status/ — update table status (staff/admin)
    """

    queryset = Table.objects.all()
    serializer_class = TableSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['number', 'location']
    ordering_fields = ['number', 'capacity', 'status']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'available']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        status = self.request.query_params.get('status')
        capacity = self.request.query_params.get('min_capacity')
        if status:
            queryset = queryset.filter(status=status)
        if capacity:
            queryset = queryset.filter(capacity__gte=capacity)
        return queryset

    @extend_schema(description='Return all tables with status=available.')
    @action(detail=False, methods=['get'], url_path='available')
    def available(self, request):
        available_tables = self.get_queryset().filter(status=Table.Status.AVAILABLE)
        serializer = TableSerializer(available_tables, many=True)
        return Response(serializer.data)

    @extend_schema(
        request=TableStatusSerializer,
        responses=TableSerializer,
        description='Update the status of a specific table.',
    )
    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        table = self.get_object()
        serializer = TableStatusSerializer(table, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(TableSerializer(table).data)
