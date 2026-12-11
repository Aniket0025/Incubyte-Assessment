import { Suspense, lazy } from 'react';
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
import { useAuth } from './hooks/useAuth';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const SavedEventsPage = lazy(() => import('./pages/SavedEventsPage'));
const WaitlistPage = lazy(() => import('./pages/WaitlistPage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
      <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E5DDD0]" />
      <div className="h-44 animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
    </div>
  );
}

function HomeOrLanding() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <HomePage /> : <LandingPage />;
}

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
                  <Suspense fallback={<PageLoader />}>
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
                  </Suspense>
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
