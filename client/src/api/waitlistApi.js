import axiosClient from './axiosClient';

export const waitlistApi = {
  joinWaitlist: async (eventId, ticketsRequested = 1) => {
    const { data } = await axiosClient.post(`/events/${eventId}/waitlist`, { ticketsRequested });
    return data.data;
  },
  leaveWaitlist: async (eventId) => {
    const { data } = await axiosClient.delete(`/events/${eventId}/waitlist`);
    return data;
  },
  getMyWaitlist: async () => {
    const { data } = await axiosClient.get('/waitlist/me');
    return data.data;
  },
  getEventWaitlist: async (eventId) => {
    const { data } = await axiosClient.get(`/events/${eventId}/waitlist`);
    return data.data;
  },
};
