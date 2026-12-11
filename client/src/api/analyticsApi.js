import axiosClient from './axiosClient';

export const analyticsApi = {
  getAdminAnalytics: async () => {
    const { data } = await axiosClient.get('/admin/analytics');
    return data.data;
  },
};
