import { useCallback, useEffect, useMemo, useState } from 'react';
import { preferenceApi } from '../api/preferenceApi';
import { useAuth } from '../hooks/useAuth';
import { PreferencesContext } from './preferenceContext';

export function PreferencesProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshPreferences = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      setFavorites([]);
      return;
    }
    setLoading(true);
    try {
      const data = await preferenceApi.getPreferences();
      setWishlist(data.wishlist || []);
      setFavorites(data.favorites || []);
    } catch {
      // Non-fatal: keep empty saved lists if initial fetch fails
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshPreferences();
  }, [refreshPreferences]);

  const wishlistIds = useMemo(() => new Set(wishlist.map((item) => item._id)), [wishlist]);
  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item._id)), [favorites]);

  const toggleSavedList = useCallback(
    async (listType, event) => {
      const activeSet = listType === 'wishlist' ? wishlistIds : favoriteIds;
      const isCurrentlySaved = activeSet.has(event._id);

      const data = isCurrentlySaved
        ? await preferenceApi.removeFromList(listType, event._id)
        : await preferenceApi.addToList(listType, event._id);

      setWishlist(data.wishlist || []);
      setFavorites(data.favorites || []);
      return !isCurrentlySaved;
    },
    [wishlistIds, favoriteIds]
  );

  const toggleWishlist = useCallback(
    (event) => toggleSavedList('wishlist', event),
    [toggleSavedList]
  );

  const toggleFavorite = useCallback(
    (event) => toggleSavedList('favorites', event),
    [toggleSavedList]
  );

  const decrementSavedEventSeats = useCallback((eventId, tickets) => {
    const updateSeats = (items) =>
      items.map((item) =>
        item._id === eventId
          ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - tickets) }
          : item
      );
    setWishlist(updateSeats);
    setFavorites(updateSeats);
  }, []);

  const updateSavedEventRating = useCallback((eventId, { averageRating, reviewCount }) => {
    const patchRating = (items) =>
      items.map((item) =>
        item._id === eventId ? { ...item, averageRating, reviewCount } : item
      );
    setWishlist(patchRating);
    setFavorites(patchRating);
  }, []);

  const value = useMemo(
    () => ({
      wishlist,
      favorites,
      wishlistIds,
      favoriteIds,
      loading,
      refreshPreferences,
      toggleWishlist,
      toggleFavorite,
      decrementSavedEventSeats,
      updateSavedEventRating,
    }),
    [
      wishlist,
      favorites,
      wishlistIds,
      favoriteIds,
      loading,
      refreshPreferences,
      toggleWishlist,
      toggleFavorite,
      decrementSavedEventSeats,
      updateSavedEventRating,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
