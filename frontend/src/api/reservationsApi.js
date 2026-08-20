import api from './axiosInstance';

export const getReservations = (params) => api.get('/api/reservations/', { params });
export const getReservation = (id) => api.get(`/api/reservations/${id}/`);
export const createReservation = (data) => api.post('/api/reservations/', data);
export const updateReservation = (id, data) => api.patch(`/api/reservations/${id}/`, data);
export const deleteReservation = (id) => api.delete(`/api/reservations/${id}/`);
