import axiosClient from './axiosClient';

export const authApi = {
  register: async (payload) => {
    const { data } = await axiosClient.post('/auth/register', payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await axiosClient.post('/auth/login', payload);
    return data.data;
  },
  getDemoAccounts: async () => {
    const { data } = await axiosClient.get('/auth/demo-accounts');
    return data.data;
  },
  demoLogin: async (role) => {
    const { data } = await axiosClient.post('/auth/demo-login', { role });
    return data.data;
  },
};
