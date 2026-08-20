from django.db import models
from tables.models import Table
from menu.models import MenuItem


class Order(models.Model):
    """
    Represents a customer order tied to a table.
    Tracks status through its lifecycle from placement to payment.
    """

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        CONFIRMED = 'confirmed', 'Confirmed'
        PREPARING = 'preparing', 'Preparing'
        READY = 'ready', 'Ready to Serve'
        SERVED = 'served', 'Served'
        PAID = 'paid', 'Paid'
        CANCELLED = 'cancelled', 'Cancelled'

    table = models.ForeignKey(
        Table,
        on_delete=models.PROTECT,
        related_name='orders',
        null=True,
        blank=True,
        help_text='Leave blank for takeaway orders.',
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    notes = models.TextField(blank=True, help_text='General order notes for kitchen staff.')
    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        editable=False,
    )
    created_by = models.ForeignKey(
        'auth.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        table_str = f'Table #{self.table.number}' if self.table else 'Takeaway'
        return f'Order #{self.pk} — {table_str} ({self.status})'

    def recalculate_total(self):
        """Recalculate and save the total amount based on all order items."""
        total = sum(item.subtotal for item in self.items.all())
        self.total_amount = total
        self.save(update_fields=['total_amount'])


class OrderItem(models.Model):
    """A single line item within an order."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    menu_item = models.ForeignKey(
        MenuItem,
        on_delete=models.PROTECT,
        related_name='order_items',
    )
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        editable=False,
        help_text='Price captured at time of ordering (prevents retroactive price changes).',
    )
    special_instructions = models.TextField(blank=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.quantity}x {self.menu_item.name} for Order #{self.order_id}'

    @property
    def subtotal(self):
        return self.quantity * self.unit_price

    def save(self, *args, **kwargs):
        # Capture the price at the time of ordering
        if not self.unit_price:
            self.unit_price = self.menu_item.price
        super().save(*args, **kwargs)
