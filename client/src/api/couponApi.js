import axiosClient from './axiosClient';

export const couponApi = {
  getActive: async () => {
    const { data } = await axiosClient.get('/coupons/active');
    return data.data;
  },
  validate: async ({ code, eventId, tickets, seatNumbers }) => {
    const payload = {
      code,
      eventId,
      ...(Array.isArray(seatNumbers) && seatNumbers.length > 0 ? { seatNumbers } : { tickets }),
    };
    const { data } = await axiosClient.post('/coupons/validate', payload);
    return data.data;
  },
  getAll: async () => {
    const { data } = await axiosClient.get('/coupons');
    return data.data;
  },
  create: async (payload) => {
    const { data } = await axiosClient.post('/coupons', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await axiosClient.patch(`/coupons/${id}`, payload);
    return data.data;
  },
  toggleStatus: async (id, isActive) => {
    const { data } = await axiosClient.patch(`/coupons/${id}/status`, { isActive });
    return data.data;
  },
  remove: async (id) => {
    const { data } = await axiosClient.delete(`/coupons/${id}`);
    return data.data;
  },
};
