from django.db import models


class Table(models.Model):
    """A physical dining table in the restaurant."""

    class Status(models.TextChoices):
        AVAILABLE = 'available', 'Available'
        OCCUPIED = 'occupied', 'Occupied'
        RESERVED = 'reserved', 'Reserved'
        MAINTENANCE = 'maintenance', 'Under Maintenance'

    number = models.PositiveIntegerField(unique=True, help_text='Table number visible to staff.')
    capacity = models.PositiveIntegerField(help_text='Maximum number of guests.')
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.AVAILABLE,
    )
    location = models.CharField(
        max_length=100,
        blank=True,
        help_text='E.g. "Indoor", "Patio", "Bar Area".',
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['number']

    def __str__(self):
        return f'Table #{self.number} ({self.capacity} seats) — {self.status}'

    @property
    def is_available(self):
        return self.status == self.Status.AVAILABLE
