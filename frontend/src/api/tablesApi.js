import api from './axiosInstance';

export const getTables = (params) => api.get('/api/tables/', { params });
export const getTable = (id) => api.get(`/api/tables/${id}/`);
export const createTable = (data) => api.post('/api/tables/', data);
export const updateTable = (id, data) => api.patch(`/api/tables/${id}/`, data);
export const deleteTable = (id) => api.delete(`/api/tables/${id}/`);
