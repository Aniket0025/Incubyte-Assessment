import axiosClient from './axiosClient';

export const bookingApi = {
  bookTickets: async (eventId, tickets, seatNumbers, paymentId) => {
    const payload = {
      tickets,
      ...(Array.isArray(seatNumbers) && seatNumbers.length > 0 ? { seatNumbers } : {}),
      ...(paymentId ? { paymentId } : {}),
    };
    const { data } = await axiosClient.post(`/events/${eventId}/book`, payload);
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
