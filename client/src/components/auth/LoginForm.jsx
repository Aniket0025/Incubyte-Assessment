import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertCircle, User, ShieldCheck, Eye, EyeOff, Sparkles } from 'lucide-react';

export default function LoginForm({
  onSubmit,
  onDemoSignIn = null,
  isSubmitting,
  error,
  demoAccounts = [],
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [revealedDemoId, setRevealedDemoId] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ email, password });
  };

  const handleFillDemo = (account) => {
    setEmail(account.email || '');
    if (account.password) {
      setPassword(account.password);
    }
  };

  const handleInstantSignIn = (account) => {
    if (typeof onDemoSignIn === 'function') {
      onDemoSignIn(account);
      return;
    }
    setEmail(account.email || '');
    if (account.password) {
      setPassword(account.password);
      onSubmit({ email: account.email, password: account.password });
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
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
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]"
          >
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#181615] placeholder-[#9B9186] transition-colors focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 py-2.5 pr-10 pl-3.5 text-sm text-[#181615] placeholder-[#9B9186] transition-colors focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C837A] hover:text-[#181615]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in to Box Office'}
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="text-center text-xs text-[#5C554E]">
          New to Marquee?{' '}
          <Link to="/register" className="font-semibold text-[#C84B31] hover:underline">
            Create a patron account
          </Link>
        </p>
      </form>

      {demoAccounts.length > 0 && (
        <div className="border-t border-dashed border-[#D8CEBE] pt-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              <Sparkles className="h-3.5 w-3.5 text-[#C84B31]" />
              Quick Demo Credentials
            </span>
            <span className="text-[11px] text-[#8C837A]">1-click access by role</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {demoAccounts.map((account) => {
              const isAdminRole = account.role === 'ADMIN';
              const Icon = isAdminRole ? ShieldCheck : User;
              const isRevealed = revealedDemoId === account.id;
              const hasLocalPassword = Boolean(account.password);

              return (
                <div
                  key={account.id}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#181615]">
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            isAdminRole ? 'text-[#C84B31]' : 'text-[#1E4D3B]'
                          }`}
                        />
                        {account.label}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          isAdminRole
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#181615] text-[#FAF7F2]'
                        }`}
                      >
                        {account.role}
                      </span>
                    </div>

                    <p className="text-[11px] leading-snug text-[#5C554E]">{account.subtitle}</p>

                    <div className="space-y-0.5 rounded-lg border border-[#E5DDD0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#181615]">
                      <p className="truncate">{account.email}</p>
                      {hasLocalPassword ? (
                        <div className="flex items-center justify-between gap-2 text-[#5C554E]">
                          <span className="truncate">
                            {isRevealed ? account.password : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedDemoId((curr) => (curr === account.id ? '' : account.id))
                            }
                            aria-label={
                              isRevealed
                                ? `Hide ${account.label} password`
                                : `Reveal ${account.label} password`
                            }
                            className="shrink-0 text-[#8C837A] hover:text-[#181615]"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3 w-3" />
                            ) : (
                              <Eye className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <p className="text-[10px] text-[#1E4D3B]">1-click instant demo session</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    {hasLocalPassword && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleFillDemo(account)}
                        className="flex-1 rounded-lg border border-[#D8CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#181615] disabled:opacity-50"
                      >
                        Fill
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleInstantSignIn(account)}
                      className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white transition-colors disabled:opacity-50 ${
                        isAdminRole
                          ? 'bg-[#C84B31] hover:bg-[#A83B24]'
                          : 'bg-[#1E4D3B] hover:bg-[#15382A]'
                      }`}
                    >
                      {hasLocalPassword ? 'Sign In' : `Sign In as ${account.label}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
