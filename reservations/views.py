from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, OpenApiParameter

from .models import Reservation
from .serializers import ReservationSerializer
from tables.models import Table


class ReservationViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for table reservations.
    Includes overlap and capacity validation at the serializer level.
    """

    queryset = Reservation.objects.select_related('table').all()
    serializer_class = ReservationSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['customer_name', 'customer_phone', 'customer_email']
    ordering_fields = ['reservation_date', 'reservation_time', 'created_at']
    ordering = ['reservation_date', 'reservation_time']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        date = self.request.query_params.get('date')
        status = self.request.query_params.get('status')
        table_id = self.request.query_params.get('table')
        if date:
            queryset = queryset.filter(reservation_date=date)
        if status:
            queryset = queryset.filter(status=status)
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        return queryset

    def perform_create(self, serializer):
        reservation = serializer.save()
        # Mark the table as reserved
        table = reservation.table
        if table.status == Table.Status.AVAILABLE:
            table.status = Table.Status.RESERVED
            table.save(update_fields=['status'])

    @extend_schema(description='Cancel a reservation by its ID.')
    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status in [Reservation.Status.COMPLETED, Reservation.Status.CANCELLED]:
            return Response(
                {'detail': f'Cannot cancel a reservation with status "{reservation.status}".'},
                status=400,
            )
        reservation.status = Reservation.Status.CANCELLED
        reservation.save(update_fields=['status'])

        # Free the table if no other active reservations
        table = reservation.table
        active_reservations = table.reservations.filter(
            status__in=[Reservation.Status.PENDING, Reservation.Status.CONFIRMED]
        ).exclude(pk=reservation.pk)
        if not active_reservations.exists() and table.status == Table.Status.RESERVED:
            table.status = Table.Status.AVAILABLE
            table.save(update_fields=['status'])

        return Response(ReservationSerializer(reservation).data)
