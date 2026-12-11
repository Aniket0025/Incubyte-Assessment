import axiosClient from './axiosClient';

export const notificationApi = {
  getNotifications: async () => {
    const { data } = await axiosClient.get('/notifications');
    return data.data;
  },
  markRead: async (notificationId) => {
    const { data } = await axiosClient.patch(`/notifications/${notificationId}/read`);
    return data.data;
  },
  markAllRead: async () => {
    const { data } = await axiosClient.patch('/notifications/read-all');
    return data.data;
  },
};
