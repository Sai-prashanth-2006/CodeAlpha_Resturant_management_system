from django.db import models


class InventoryItem(models.Model):
    """
    A stock item managed in the restaurant's inventory
    (e.g., ingredients, beverages, packaging).
    """

    class Unit(models.TextChoices):
        KG = 'kg', 'Kilograms'
        GRAMS = 'g', 'Grams'
        LITERS = 'L', 'Liters'
        ML = 'ml', 'Milliliters'
        PIECES = 'pcs', 'Pieces'
        DOZEN = 'dozen', 'Dozen'
        BOXES = 'boxes', 'Boxes'

    name = models.CharField(max_length=200, unique=True)
    unit = models.CharField(max_length=20, choices=Unit.choices, default=Unit.PIECES)
    quantity_in_stock = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    minimum_threshold = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=10,
        help_text='Quantity below which a stock alert is triggered.',
    )
    cost_per_unit = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Cost per unit for inventory valuation.',
    )
    supplier = models.CharField(max_length=200, blank=True)
    last_restocked = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.quantity_in_stock} {self.unit})'

    @property
    def is_low_stock(self):
        return self.quantity_in_stock <= self.minimum_threshold

    @property
    def stock_value(self):
        if self.cost_per_unit:
            return self.quantity_in_stock * self.cost_per_unit
        return None


class StockTransaction(models.Model):
    """
    A log entry for every change to an inventory item's quantity
    (restock, deduction, waste, etc.).
    """

    class TransactionType(models.TextChoices):
        RESTOCK = 'restock', 'Restock'
        DEDUCTION = 'deduction', 'Deduction (Order)'
        ADJUSTMENT = 'adjustment', 'Manual Adjustment'
        WASTE = 'waste', 'Waste / Spoilage'

    item = models.ForeignKey(
        InventoryItem,
        on_delete=models.CASCADE,
        related_name='transactions',
    )
    transaction_type = models.CharField(max_length=20, choices=TransactionType.choices)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    note = models.TextField(blank=True)
    created_by = models.ForeignKey(
        'auth.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='stock_transactions',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.transaction_type} {self.quantity} {self.item.unit} of {self.item.name}'
