import { useContext } from 'react';
import { ThemeContext } from '../context/themeContext';

const FALLBACK_THEME = {
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
};

export const useTheme = () => {
  return useContext(ThemeContext) || FALLBACK_THEME;
};
