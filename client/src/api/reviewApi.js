import axiosClient from './axiosClient';

export const reviewApi = {
  getEventReviews: async (eventId) => {
    const { data } = await axiosClient.get(`/events/${eventId}/reviews`);
    return data.data;
  },
  createReview: async (eventId, payload) => {
    const { data } = await axiosClient.post(`/events/${eventId}/reviews`, payload);
    return data.data;
  },
  updateReview: async (reviewId, payload) => {
    const { data } = await axiosClient.put(`/reviews/${reviewId}`, payload);
    return data.data;
  },
  deleteReview: async (reviewId) => {
    const { data } = await axiosClient.delete(`/reviews/${reviewId}`);
    return data.data;
  },
};
