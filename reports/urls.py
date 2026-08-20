from django.urls import path
from .views import DailySalesReportView, StockAlertsReportView, PopularItemsReportView

urlpatterns = [
    path('daily-sales/', DailySalesReportView.as_view(), name='report-daily-sales'),
    path('stock-alerts/', StockAlertsReportView.as_view(), name='report-stock-alerts'),
    path('popular-items/', PopularItemsReportView.as_view(), name='report-popular-items'),
]
