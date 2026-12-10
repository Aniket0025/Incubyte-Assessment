import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertCircle } from 'lucide-react';

export default function RegisterForm({ onSubmit, isSubmitting, error }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ name, email, password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3.5 py-2.5 text-sm text-[#9E2A2B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="register-name" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
          Full Name
        </label>
        <input
          id="register-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Doe"
          className="mt-1.5 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#181615] placeholder-[#9B9186] transition-colors focus:border-[#C84B31] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="register-email" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
          Email Address
        </label>
        <input
          id="register-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@example.com"
          className="mt-1.5 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#181615] placeholder-[#9B9186] transition-colors focus:border-[#C84B31] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="register-password" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
          Password
        </label>
        <input
          id="register-password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 characters"
          className="mt-1.5 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#181615] placeholder-[#9B9186] transition-colors focus:border-[#C84B31] focus:bg-white focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Creating account...' : 'Create Patron Account'}
        <ArrowRight className="h-4 w-4" />
      </button>

      <p className="text-center text-xs text-[#5C554E]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#C84B31] hover:underline">
          Sign in here
        </Link>
      </p>
    </form>
  );
}
