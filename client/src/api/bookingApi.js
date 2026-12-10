import axiosClient from './axiosClient';

export const bookingApi = {
  bookTickets: async (eventId, tickets) => {
    const { data } = await axiosClient.post(`/events/${eventId}/book`, { tickets });
    return data.data;
  },
  getMyBookings: async () => {
    const { data } = await axiosClient.get('/bookings/me');
    return data.data;
  },
  cancelBooking: async (bookingId) => {
    const { data } = await axiosClient.post(`/bookings/${bookingId}/cancel`);
    return data.data;
  },
};
