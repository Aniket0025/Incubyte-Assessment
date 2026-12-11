import axiosClient from './axiosClient';

export const preferenceApi = {
  getPreferences: async () => {
    const { data } = await axiosClient.get('/preferences');
    return data.data;
  },
  addToList: async (listType, eventId) => {
    const { data } = await axiosClient.post(`/preferences/${listType}/${eventId}`);
    return data.data;
  },
  removeFromList: async (listType, eventId) => {
    const { data } = await axiosClient.delete(`/preferences/${listType}/${eventId}`);
    return data.data;
  },
};
