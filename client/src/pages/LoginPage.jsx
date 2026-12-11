import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../hooks/useAuth';
import LoginForm from '../components/auth/LoginForm';
import { getDemoAccounts, mergeDemoAccounts } from '../config/demoAccounts';

export default function LoginPage() {
  const { isAuthenticated, loginSession } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [remoteDemos, setRemoteDemos] = useState([]);

  useEffect(() => {
    let active = true;
    authApi
      .getDemoAccounts()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setRemoteDemos(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const demoAccounts = mergeDemoAccounts(getDemoAccounts(), remoteDemos);

  const handleLogin = async (credentials) => {
    setError('');
    setIsSubmitting(true);
    try {
      const authData = await authApi.login(credentials);
      loginSession(authData);
      navigate(authData.user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoSignIn = async (account) => {
    setError('');
    setIsSubmitting(true);
    try {
      const role = account.role === 'ADMIN' ? 'admin' : 'user';
      const authData = account.password
        ? await authApi.login({ email: account.email, password: account.password })
        : await authApi.demoLogin(role);
      loginSession(authData);
      navigate(authData.user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not sign in to demo account'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-5xl items-center px-3.5 py-6 sm:px-6 sm:py-10">
      <div className="grid w-full overflow-hidden rounded-2xl border border-[#E5DDD0] bg-white shadow-sm md:grid-cols-12">
        <div className="auth-hero-dark flex flex-col justify-between border-b border-[#E5DDD0] bg-[#181615] p-5 text-[#FAF7F2] sm:p-8 md:col-span-5 md:border-r md:border-b-0">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1">
              <Ticket className="h-3.5 w-3.5 text-[#E88A73]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E5DDD0]">
                Season 2026
              </span>
            </div>
            <h1 className="font-display mt-4 text-2xl leading-tight font-semibold sm:mt-6 sm:text-3xl">
              Reserve your seat before the curtain rises.
            </h1>
            <p className="mt-2.5 text-xs leading-relaxed text-[#B9B0A6] sm:mt-3 sm:text-sm">
              Discover curated concerts, conferences, sports fixtures, and stage productions with real-time seat guarantees.
            </p>
          </div>
          <div className="mt-5 hidden border-t border-dashed border-white/20 pt-4 sm:mt-8 sm:block sm:pt-5">
            <p className="font-mono text-xs text-[#B9B0A6]">
              INSTANT PASS ISSUANCE &middot; TRANSPARENT CANCELLATIONS
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-10 md:col-span-7">
          <div className="mb-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#C84B31]">
              Patron Access
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#181615]">
              Sign in to your account
            </h2>
          </div>
          <LoginForm
            onSubmit={handleLogin}
            onDemoSignIn={handleDemoSignIn}
            isSubmitting={isSubmitting}
            error={error}
            demoAccounts={demoAccounts}
          />
        </div>
      </div>
    </div>
  );
}
