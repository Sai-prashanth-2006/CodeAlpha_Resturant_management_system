from datetime import datetime, timedelta
from decimal import Decimal

from rest_framework import serializers
from .models import Reservation
from tables.models import Table


class ReservationSerializer(serializers.ModelSerializer):
    table_number = serializers.IntegerField(source='table.number', read_only=True)
    table_capacity = serializers.IntegerField(source='table.capacity', read_only=True)

    class Meta:
        model = Reservation
        fields = [
            'id', 'table', 'table_number', 'table_capacity',
            'customer_name', 'customer_phone', 'customer_email',
            'party_size', 'reservation_date', 'reservation_time',
            'duration_hours', 'status', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']

    def validate(self, attrs):
        """
        Business rules validation:
        1. Party size must not exceed table capacity.
        2. The table must not have conflicting reservations in the same time window.
        """
        table = attrs.get('table') or (self.instance.table if self.instance else None)
        party_size = attrs.get('party_size', getattr(self.instance, 'party_size', None))
        reservation_date = attrs.get('reservation_date', getattr(self.instance, 'reservation_date', None))
        reservation_time = attrs.get('reservation_time', getattr(self.instance, 'reservation_time', None))
        duration_hours = attrs.get('duration_hours', getattr(self.instance, 'duration_hours', Decimal('2.0')))

        # Rule 1: Party size check
        if table and party_size and party_size > table.capacity:
            raise serializers.ValidationError(
                f'Party size ({party_size}) exceeds table capacity ({table.capacity}).'
            )

        # Rule 2: Overlapping reservation check
        if table and reservation_date and reservation_time:
            start_dt = datetime.combine(reservation_date, reservation_time)
            end_dt = start_dt + timedelta(hours=float(duration_hours))

            overlapping = Reservation.objects.filter(
                table=table,
                reservation_date=reservation_date,
                status__in=[Reservation.Status.PENDING, Reservation.Status.CONFIRMED],
            ).exclude(pk=self.instance.pk if self.instance else None)

            for res in overlapping:
                existing_start = datetime.combine(res.reservation_date, res.reservation_time)
                existing_end = existing_start + timedelta(hours=float(res.duration_hours))
                if start_dt < existing_end and end_dt > existing_start:
                    raise serializers.ValidationError(
                        f'Table #{table.number} already has a reservation from '
                        f'{existing_start.strftime("%H:%M")} to {existing_end.strftime("%H:%M")} '
                        f'on {reservation_date}.'
                    )

        return attrs
