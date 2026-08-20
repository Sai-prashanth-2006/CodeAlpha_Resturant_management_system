import api from './axiosInstance';

export const getDailySales = (params) => api.get('/api/reports/daily-sales/', { params });
export const getStockAlerts = () => api.get('/api/reports/stock-alerts/');
export const getPopularItems = (params) => api.get('/api/reports/popular-items/', { params });
