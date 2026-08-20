import api from './axiosInstance';

// Menu Items — /api/menu/items/
export const getMenuItems = (params) => api.get('/api/menu/items/', { params });
export const getMenuItem = (id) => api.get(`/api/menu/items/${id}/`);
export const createMenuItem = (data) => api.post('/api/menu/items/', data);
export const updateMenuItem = (id, data) => api.patch(`/api/menu/items/${id}/`, data);
export const deleteMenuItem = (id) => api.delete(`/api/menu/items/${id}/`);

// Categories — /api/menu/categories/
export const getCategories = () => api.get('/api/menu/categories/');
export const createCategory = (data) => api.post('/api/menu/categories/', data);
