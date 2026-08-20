"""
Reports views for the Restaurant Management System.

Provides analytical endpoints:
- Daily sales summary
- Stock alerts
- Popular menu items
"""

from datetime import date, timedelta

from django.db.models import Sum, Count, F, DecimalField
from django.db.models.functions import TruncDate
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from drf_spectacular.utils import extend_schema, OpenApiParameter
from drf_spectacular.types import OpenApiTypes

from orders.models import Order, OrderItem
from inventory.models import InventoryItem


class DailySalesReportView(APIView):
    """
    GET /api/reports/daily-sales/

    Returns order totals per day for a date range.
    Query params:
      - from_date (YYYY-MM-DD, default: 30 days ago)
      - to_date   (YYYY-MM-DD, default: today)
    """

    permission_classes = [IsAdminUser]

    @extend_schema(
        parameters=[
            OpenApiParameter('from_date', OpenApiTypes.DATE, description='Start date (YYYY-MM-DD)'),
            OpenApiParameter('to_date', OpenApiTypes.DATE, description='End date (YYYY-MM-DD)'),
        ],
        description='Daily sales summary for a given date range (admin only).',
    )
    def get(self, request):
        to_date = request.query_params.get('to_date', str(date.today()))
        from_date = request.query_params.get('from_date', str(date.today() - timedelta(days=30)))

        daily_sales = (
            Order.objects
            .filter(
                status=Order.Status.PAID,
                created_at__date__gte=from_date,
                created_at__date__lte=to_date,
            )
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(
                total_revenue=Sum('total_amount'),
                order_count=Count('id'),
            )
            .order_by('day')
        )

        total_revenue = sum(row['total_revenue'] or 0 for row in daily_sales)
        total_orders = sum(row['order_count'] for row in daily_sales)

        return Response({
            'from_date': from_date,
            'to_date': to_date,
            'summary': {
                'total_revenue': total_revenue,
                'total_orders': total_orders,
            },
            'daily_breakdown': list(daily_sales),
        })


class StockAlertsReportView(APIView):
    """
    GET /api/reports/stock-alerts/

    Returns all inventory items at or below their minimum threshold.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(description='List all inventory items that are at or below their minimum stock threshold.')
    def get(self, request):
        from django.db.models import F as DbF
        low_items = InventoryItem.objects.filter(
            quantity_in_stock__lte=DbF('minimum_threshold')
        ).values(
            'id', 'name', 'unit', 'quantity_in_stock', 'minimum_threshold', 'supplier'
        )

        return Response({
            'count': low_items.count(),
            'items': list(low_items),
        })


class PopularItemsReportView(APIView):
    """
    GET /api/reports/popular-items/

    Returns the top 10 most ordered menu items by quantity.
    Query params:
      - limit (default: 10)
      - from_date (YYYY-MM-DD, optional)
      - to_date   (YYYY-MM-DD, optional)
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter('limit', OpenApiTypes.INT, description='Number of items to return (default: 10)'),
            OpenApiParameter('from_date', OpenApiTypes.DATE, description='Start date filter'),
            OpenApiParameter('to_date', OpenApiTypes.DATE, description='End date filter'),
        ],
        description='Top ordered menu items by total quantity sold.',
    )
    def get(self, request):
        limit = int(request.query_params.get('limit', 10))
        from_date = request.query_params.get('from_date')
        to_date = request.query_params.get('to_date')

        qs = OrderItem.objects.filter(
            order__status__in=[Order.Status.SERVED, Order.Status.PAID]
        )
        if from_date:
            qs = qs.filter(order__created_at__date__gte=from_date)
        if to_date:
            qs = qs.filter(order__created_at__date__lte=to_date)

        popular = (
            qs
            .values('menu_item__id', 'menu_item__name', 'menu_item__price')
            .annotate(
                total_quantity=Sum('quantity'),
                total_revenue=Sum(F('quantity') * F('unit_price'), output_field=DecimalField()),
                order_count=Count('order', distinct=True),
            )
            .order_by('-total_quantity')[:limit]
        )

        return Response({
            'limit': limit,
            'items': list(popular),
        })
