import api from './axiosInstance';

export const getOrders = (params) => api.get('/api/orders/', { params });
export const getOrder = (id) => api.get(`/api/orders/${id}/`);
export const createOrder = (data) => api.post('/api/orders/', data);
export const updateOrderStatus = (id, status) =>
  api.patch(`/api/orders/${id}/status/`, { status });
export const deleteOrder = (id) => api.delete(`/api/orders/${id}/`);
export const getOrderItems = (id) => api.get(`/api/orders/${id}/items/`);
