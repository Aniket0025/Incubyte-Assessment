import { useContext } from 'react';
import { WaitlistContext } from '../context/waitlistContext';

export function useWaitlist() {
  const context = useContext(WaitlistContext);
  if (!context) {
    throw new Error('useWaitlist must be used within a WaitlistProvider');
  }
  return context;
}
