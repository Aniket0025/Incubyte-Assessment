import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { WaitlistProvider } from './context/WaitlistContext';
import Navbar from './components/common/Navbar';
import MobileBottomNav from './components/common/MobileBottomNav';
import PwaInstallPrompt from './components/common/PwaInstallPrompt';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminRoute from './components/common/AdminRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import CalendarPage from './pages/CalendarPage';
import { useAuth } from './hooks/useAuth';

function HomeOrLanding() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <HomePage /> : <LandingPage />;
}
import SavedEventsPage from './pages/SavedEventsPage';
import WaitlistPage from './pages/WaitlistPage';
import MyBookingsPage from './pages/MyBookingsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PreferencesProvider>
          <WaitlistProvider>
            <BrowserRouter>
              <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#FAF7F2] text-[#181615] transition-colors duration-200">
                <Navbar />
                <main className="min-w-0 flex-1 pb-20 md:pb-0">
                  <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/" element={<HomeOrLanding />} />
                    <Route
                      path="/calendar"
                      element={
                        <ProtectedRoute>
                          <CalendarPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/saved"
                      element={
                        <ProtectedRoute>
                          <SavedEventsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/waitlist"
                      element={
                        <ProtectedRoute>
                          <WaitlistPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/bookings"
                      element={
                        <ProtectedRoute>
                          <MyBookingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminDashboardPage />
                        </AdminRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </main>
                <Footer />
                <MobileBottomNav />
                <PwaInstallPrompt />
              </div>
            </BrowserRouter>
          </WaitlistProvider>
        </PreferencesProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
