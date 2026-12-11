import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../hooks/useAuth';
import RegisterForm from '../components/auth/RegisterForm';

export default function RegisterPage() {
  const { isAuthenticated, loginSession } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleRegister = async (payload) => {
    setError('');
    setIsSubmitting(true);
    try {
      const authData = await authApi.register(payload);
      loginSession(authData);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to register account'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-5xl items-center px-3.5 py-6 sm:px-6 sm:py-10">
      <div className="grid w-full overflow-hidden rounded-2xl border border-[#E5DDD0] bg-white shadow-sm md:grid-cols-12">
        <div className="flex flex-col justify-between border-b border-[#E5DDD0] bg-[#F2EDE4] p-5 text-[#181615] sm:p-8 md:col-span-5 md:border-r md:border-b-0">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D8CEBE] bg-white px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-[#C84B31]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5C554E]">
                Box Office Pass
              </span>
            </div>
            <h1 className="font-display mt-4 text-2xl leading-tight font-semibold sm:mt-6 sm:text-3xl">
              One pass for every stage in town.
            </h1>
            <p className="mt-2.5 text-xs leading-relaxed text-[#5C554E] sm:mt-3 sm:text-sm">
              Create an account to search live schedules, lock in ticket pricing at booking time, and manage bookings effortlessly.
            </p>
          </div>
          <div className="mt-5 hidden border-t border-dashed border-[#D8CEBE] pt-4 sm:mt-8 sm:block sm:pt-5">
            <p className="font-mono text-xs text-[#5C554E]">
              ZERO HIDDEN FEES &middot; LIVE SEAT COUNTS
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-10 md:col-span-7">
          <div className="mb-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#C84B31]">
              New Patron
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#181615]">
              Create your account
            </h2>
          </div>
          <RegisterForm onSubmit={handleRegister} isSubmitting={isSubmitting} error={error} />
        </div>
      </div>
    </div>
  );
}
