import api from './axiosInstance';

export const getInventory = (params) => api.get('/api/inventory/', { params });
export const getInventoryItem = (id) => api.get(`/api/inventory/${id}/`);
export const createInventoryItem = (data) => api.post('/api/inventory/', data);
export const updateInventoryItem = (id, data) => api.patch(`/api/inventory/${id}/`, data);
export const deleteInventoryItem = (id) => api.delete(`/api/inventory/${id}/`);
export const restockItem = (id, quantity, note = '') =>
  api.post(`/api/inventory/${id}/restock/`, { quantity, note });
export const getInventoryAlerts = () => api.get('/api/inventory/alerts/');
export const getTransactions = (params) => api.get('/api/inventory/transactions/', { params });
