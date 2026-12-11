import axiosClient from './axiosClient';

export const eventApi = {
  getUpcoming: async (options = {}) => {
    const params = options.includePast ? { includePast: true } : undefined;
    const { data } = await axiosClient.get('/events', { params });
    return data.data;
  },
  search: async (filters) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await axiosClient.get('/events/search', { params });
    return data.data;
  },
  create: async (payload) => {
    const { data } = await axiosClient.post('/events', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await axiosClient.put(`/events/${id}`, payload);
    return data.data;
  },
  remove: async (id) => {
    const { data } = await axiosClient.delete(`/events/${id}`);
    return data;
  },
  addSeats: async (id, seats) => {
    const { data } = await axiosClient.post(`/events/${id}/add-seats`, { seats });
    return data.data;
  },
  getSeatMap: async (id) => {
    const { data } = await axiosClient.get(`/events/${id}/seats`);
    return data.data;
  },
  uploadBanner: async (imageDataUrl) => {
    const { data } = await axiosClient.post('/events/upload-banner', { imageDataUrl });
    return data.data;
  },
};
