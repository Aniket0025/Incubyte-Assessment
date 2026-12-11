import axiosClient from './axiosClient';

export const paymentApi = {
  simulatePayment: async (payload) => {
    const { data } = await axiosClient.post('/payments/simulate', payload);
    return data.data;
  },
  getMyPayments: async () => {
    const { data } = await axiosClient.get('/payments/me');
    return data.data;
  },
};
