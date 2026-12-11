import axiosClient from './axiosClient';

export const ticketApi = {
  getBookingTickets: async (bookingId) => {
    const { data } = await axiosClient.get(`/bookings/${bookingId}/tickets`);
    return data.data;
  },
  verifyTicket: async (code) => {
    const { data } = await axiosClient.post('/tickets/verify', { code });
    return data.data;
  },
  getGateSeatMap: async (eventId) => {
    const { data } = await axiosClient.get(`/tickets/event/${eventId}/gate-map`);
    return data.data;
  },
};
