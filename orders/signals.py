"""
Signals for the orders app.

- When an Order is created: set table status to 'occupied'.
- When an Order status changes to 'paid' or 'cancelled': free the table (if no other active orders).
- When an OrderItem is created: deduct inventory stock for linked ingredients.
"""

from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Order, OrderItem
from tables.models import Table


@receiver(post_save, sender=Order)
def sync_table_status_on_order(sender, instance, created, **kwargs):
    """Keep table status in sync with the order lifecycle."""
    table = instance.table
    if not table:
        return

    if created and instance.status == Order.Status.PENDING:
        # New order — mark table as occupied
        if table.status != Table.Status.OCCUPIED:
            table.status = Table.Status.OCCUPIED
            table.save(update_fields=['status'])

    elif instance.status in [Order.Status.PAID, Order.Status.CANCELLED]:
        # Order closed — check if any other active orders remain for this table
        active_orders = table.orders.exclude(pk=instance.pk).filter(
            status__in=[
                Order.Status.PENDING,
                Order.Status.CONFIRMED,
                Order.Status.PREPARING,
                Order.Status.READY,
                Order.Status.SERVED,
            ]
        )
        if not active_orders.exists():
            table.status = Table.Status.AVAILABLE
            table.save(update_fields=['status'])


@receiver(post_save, sender=OrderItem)
def deduct_inventory_on_order_item(sender, instance, created, **kwargs):
    """
    When a new OrderItem is saved, attempt to deduct from linked inventory.
    This is a best-effort operation — if no ingredient is linked, it is a no-op.
    """
    if not created:
        return

    # Recalculate the parent order's total
    instance.order.recalculate_total()

    # Future: if MenuItem has a many-to-many to InventoryItem with quantities,
    # iterate and deduct here. Currently a no-op placeholder.
    # Example:
    # for ingredient_link in instance.menu_item.ingredients.all():
    #     inventory_item = ingredient_link.inventory_item
    #     deduction = ingredient_link.quantity_per_serving * instance.quantity
    #     if inventory_item.quantity_in_stock >= deduction:
    #         inventory_item.quantity_in_stock -= deduction
    #         inventory_item.save(update_fields=['quantity_in_stock'])
