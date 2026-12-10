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
};
