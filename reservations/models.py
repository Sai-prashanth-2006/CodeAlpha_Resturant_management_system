from django.db import models
from tables.models import Table


class Reservation(models.Model):
    """A customer's reservation for a specific table at a specific date/time."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        CONFIRMED = 'confirmed', 'Confirmed'
        CANCELLED = 'cancelled', 'Cancelled'
        COMPLETED = 'completed', 'Completed'
        NO_SHOW = 'no_show', 'No Show'

    table = models.ForeignKey(
        Table,
        on_delete=models.PROTECT,
        related_name='reservations',
    )
    customer_name = models.CharField(max_length=200)
    customer_phone = models.CharField(max_length=20)
    customer_email = models.EmailField(blank=True)
    party_size = models.PositiveIntegerField()
    reservation_date = models.DateField()
    reservation_time = models.TimeField()
    duration_hours = models.DecimalField(
        max_digits=3,
        decimal_places=1,
        default=2.0,
        help_text='Expected duration of the reservation in hours.',
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    notes = models.TextField(blank=True, help_text='Special requests or dietary requirements.')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['reservation_date', 'reservation_time']

    def __str__(self):
        return (
            f'{self.customer_name} — Table #{self.table.number} '
            f'on {self.reservation_date} at {self.reservation_time}'
        )
