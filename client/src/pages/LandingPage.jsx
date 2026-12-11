import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Grid3X3,
  Heart,
  MapPin,
  Music,
  Presentation,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  Theater,
  Ticket,
  Trophy,
  User,
} from 'lucide-react';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../hooks/useAuth';
import { getDemoAccounts, mergeDemoAccounts } from '../config/demoAccounts';
import { formatCurrency } from '../utils/formatters';

const DEMO_SEATS = [
  { id: 'A1', booked: false },
  { id: 'A2', booked: true },
  { id: 'A3', booked: true },
  { id: 'A4', booked: false },
  { id: 'A5', booked: false },
  { id: 'A6', booked: false },
  { id: 'A7', booked: true },
  { id: 'A8', booked: false },
];

const SHOWCASE_CATEGORIES = [
  {
    key: 'concert',
    label: 'Concerts & Symphonies',
    sample: 'Midnight Brass & Strings Ensemble',
    venue: 'Royal Opera Conservatory',
    icon: Music,
    gradient: 'from-[#3B1810] via-[#7A2C1D] to-[#C84B31]',
    price: 850,
  },
  {
    key: 'conference',
    label: 'Summits & Keynotes',
    sample: 'Craftsmanship & Clean Systems',
    venue: 'Bandra Convention Pavilions',
    icon: Presentation,
    gradient: 'from-[#181615] via-[#2C2825] to-[#4A423C]',
    price: 1400,
  },
  {
    key: 'theatre',
    label: 'Repertory Theatre',
    sample: 'The Glass Menagerie — Revival',
    venue: 'Prithvi Repertory Stage',
    icon: Theater,
    gradient: 'from-[#102920] via-[#1E4D3B] to-[#2F6E55]',
    price: 550,
  },
  {
    key: 'sports',
    label: 'Championship Sports',
    sample: 'Premier Twilight Derby Finals',
    venue: 'National Athletics Arena',
    icon: Trophy,
    gradient: 'from-[#4F3106] via-[#87540B] to-[#B87314]',
    price: 950,
  },
];

const FEATURE_HIGHLIGHTS = [
  {
    icon: Grid3X3,
    tone: 'text-[#C84B31] bg-[#FFF4F1]',
    title: 'Interactive Seat Floor Map',
    desc: 'Pick exact rows and seats in real time. Atomic conditional updates prevent overbooking even under concurrent demand.',
  },
  {
    icon: QrCode,
    tone: 'text-[#1E4D3B] bg-[#EFF7F3]',
    title: 'Signed QR Digital Passes',
    desc: 'Every booked seat receives an HMAC-SHA256 signed QR code with fullscreen gate mode, PNG download, and print layout.',
  },
  {
    icon: ShieldCheck,
    tone: 'text-[#C84B31] bg-[#FFF4F1]',
    title: 'Gate Camera & Fraud Map',
    desc: 'Admins scan patron passes via live camera or photo upload while tracking checked-in, pending, and counterfeit attempts.',
  },
  {
    icon: Tag,
    tone: 'text-[#965B0A] bg-[#FFF8EB]',
    title: 'Promo Coupons & INR Checkout',
    desc: 'Apply percentage or flat ₹ coupons with best-deal auto-selection across Card, UPI, NetBanking, and Wallet checkout.',
  },
  {
    icon: Clock,
    tone: 'text-[#1E4D3B] bg-[#EFF7F3]',
    title: 'FIFO Waitlist & Instant Alerts',
    desc: 'Join sold-out queues with one click and receive instant notifications whenever seats are added or released.',
  },
  {
    icon: CalendarDays,
    tone: 'text-[#965B0A] bg-[#FFF8EB]',
    title: 'Season Calendar, Wishlist & Dark Mode',
    desc: 'Browse performances by monthly playbill, save favorites, share direct links, and switch to Velvet Matinee dark mode.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Browse Curated Shows',
    detail: 'Filter upcoming concerts, conferences, theatre, and sports by date range, venue, or ₹ price.',
  },
  {
    step: '02',
    title: 'Lock Your Exact Seats',
    detail: 'Select open seats on the live venue map, apply an eligible promo coupon, and complete simulated checkout.',
  },
  {
    step: '03',
    title: 'Present Your QR Pass',
    detail: 'Open your fullscreen digital pass in My Bookings for instant cryptographic verification at the venue door.',
  },
];

export default function LandingPage() {
  const { loginSession } = useAuth();
  const navigate = useNavigate();
  const [remoteDemos, setRemoteDemos] = useState([]);
  const demoAccounts = mergeDemoAccounts(getDemoAccounts(), remoteDemos);

  const [previewSeats, setPreviewSeats] = useState(['A4', 'A5']);
  const [demoLoadingRole, setDemoLoadingRole] = useState('');
  const [demoError, setDemoError] = useState('');

  useEffect(() => {
    if (typeof authApi.getDemoAccounts !== 'function') return undefined;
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

  const seatPrice = 850;
  const subtotal = previewSeats.length * seatPrice;
  const promoDiscount = subtotal > 0 ? Math.round(subtotal * 0.2) : 0;
  const payable = Math.max(0, subtotal - promoDiscount);

  const handleTogglePreviewSeat = (seatId) => {
    setPreviewSeats((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  const handleDemoLogin = async (account) => {
    setDemoError('');
    setDemoLoadingRole(account.id);
    try {
      const role = account.role === 'ADMIN' ? 'admin' : 'user';
      const authData = account.password
        ? await authApi.login({ email: account.email, password: account.password })
        : await authApi.demoLogin(role);
      loginSession(authData);
      navigate(authData.user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setDemoError(extractErrorMessage(err, 'Could not sign in with demo account'));
    } finally {
      setDemoLoadingRole('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:space-y-20 sm:px-6 sm:py-12">
      {/* Hero Section */}
      <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E5DDD0] bg-white px-3.5 py-1.5 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-[#C84B31]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C554E]">
              Season 2026 &middot; Cultural Box Office
            </span>
          </div>

          <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-[#181615] sm:text-5xl lg:text-[3.35rem]">
            Every seat verified. Every curtain call{' '}
            <span className="text-[#C84B31] italic">unforgettable.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-[#5C554E] sm:text-lg">
            Reserve concerts, summits, theatre premieres, and live sports with atomic seat locking,
            cryptographic QR entry passes, promo coupon discounts, and instant waitlist alerts.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C84B31] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A83B24]"
            >
              Create Patron Account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8CEBE] bg-white px-6 py-3.5 text-sm font-semibold text-[#181615] transition-colors hover:border-[#181615]"
            >
              Sign in to Box Office
            </Link>
          </div>

          {/* Optional Instant Demo Sign-In Strip (reads VITE_DEMO_* from env) */}
          {demoAccounts.length > 0 && (
            <div className="rounded-2xl border border-[#E5DDD0] bg-[#F2EDE4]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  Instant Live Walkthrough
                </span>
                <span className="text-[11px] text-[#8C837A]">
                  1-click access &middot; Patron or Admin Studio
                </span>
              </div>

              {demoError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#9E2A2B]">
                  {demoError}
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {demoAccounts.map((account) => {
                  const isAdminRole = account.role === 'ADMIN';
                  const Icon = isAdminRole ? ShieldCheck : User;
                  const busy = demoLoadingRole === account.id;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      disabled={Boolean(demoLoadingRole)}
                      onClick={() => handleDemoLogin(account)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                        isAdminRole
                          ? 'border-[#181615] bg-[#181615] text-[#FAF7F2] hover:bg-[#C84B31] hover:border-[#C84B31]'
                          : 'border-[#1E4D3B]/35 bg-white text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {busy
                        ? 'Signing in...'
                        : `Launch ${account.label} (${account.role})`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Trust Bar */}
          <div className="grid grid-cols-1 gap-3 border-t border-dashed border-[#D8CEBE] pt-5 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E4D3B]" />
              <div>
                <p className="text-xs font-semibold text-[#181615]">Atomic Seat Lock</p>
                <p className="text-[11px] text-[#5C554E]">Zero overbooking guarantee</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#C84B31]" />
              <div>
                <p className="text-xs font-semibold text-[#181615]">HMAC-SHA256 QR</p>
                <p className="text-[11px] text-[#5C554E]">Tamper-proof entry passes</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#965B0A]" />
              <div>
                <p className="text-xs font-semibold text-[#181615]">Rupee Promos &amp; Refunds</p>
                <p className="text-[11px] text-[#5C554E]">Instant pre-show cancellation</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Box Office Ticket Stub Preview */}
        <div className="min-w-0 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[#D8CEBE] bg-white shadow-lg">
            {/* Editorial Show Banner Header */}
            <div className="auth-hero-dark relative bg-gradient-to-br from-[#3B1810] via-[#7A2C1D] to-[#C84B31] px-5 py-5 text-[#FAF7F2]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest">
                  CON-2026-01 &middot; Interactive Preview
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                  <Heart className="h-2.5 w-2.5 fill-current" />
                  Live Pass
                </span>
              </div>

              <h2 className="font-display mt-3 text-xl font-semibold leading-snug text-white">
                Midnight Brass &amp; Strings Ensemble
              </h2>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-white/80">
                <MapPin className="h-3.5 w-3.5" />
                Royal Opera Conservatory, Mumbai
              </p>
            </div>

            {/* Interactive Seat Picker Sample */}
            <div className="space-y-4 p-5">
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold uppercase tracking-wider text-[#5C554E]">
                    Tap seats to preview total
                  </span>
                  <span className="font-mono text-[#1E4D3B]">
                    {previewSeats.length} selected
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {DEMO_SEATS.map((seat) => {
                    const selected = previewSeats.includes(seat.id);
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={seat.booked}
                        onClick={() => handleTogglePreviewSeat(seat.id)}
                        aria-pressed={selected}
                        className={`font-mono h-9 rounded-lg border text-xs font-semibold transition-all ${
                          seat.booked
                            ? 'cursor-not-allowed border-[#D8CEBE] bg-[#E5DDD0] text-[#9B9186] line-through'
                            : selected
                              ? 'border-[#C84B31] bg-[#C84B31] text-white shadow-xs'
                              : 'border-[#D8CEBE] bg-[#FAF7F2] text-[#181615] hover:border-[#C84B31]'
                        }`}
                      >
                        {seat.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ticket Perforation Divider */}
              <div className="relative flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-3.5">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 rounded bg-[#EFF7F3] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1E4D3B]">
                    <Tag className="h-2.5 w-2.5" />
                    MARQUEE20 &middot; 20% off
                  </span>
                  <p className="font-mono text-xs text-[#5C554E] tabular-nums">
                    {previewSeats.length > 0
                      ? `Seats: ${previewSeats.join(', ')}`
                      : 'Select any available seat'}
                  </p>
                </div>

                <div className="text-right">
                  {promoDiscount > 0 && (
                    <span className="font-mono block text-xs text-[#8C837A] line-through tabular-nums">
                      {formatCurrency(subtotal)}
                    </span>
                  )}
                  <span className="font-mono text-2xl font-bold text-[#181615] tabular-nums">
                    {formatCurrency(payable)}
                  </span>
                </div>
              </div>

              {/* Digital QR Stub Strip */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                    Sample Gate Pass
                  </p>
                  <p className="font-mono truncate text-xs font-semibold text-[#181615]">
                    TKT-89A4F2C1
                  </p>
                </div>
                <div className="qr-quiet-zone flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#D8CEBE] bg-white p-1.5">
                  <QrCode className="h-7 w-7 text-[#181615]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Categories Strip */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-2 border-b border-[#E5DDD0] pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
              On The Bill
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#181615] sm:text-3xl">
              Four stages, one unified box office
            </h2>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C84B31] hover:underline"
          >
            Join to browse live dates
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SHOWCASE_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to="/register"
                className="group overflow-hidden rounded-2xl border border-[#E5DDD0] bg-white transition-all hover:-translate-y-0.5 hover:border-[#C84B31] hover:shadow-md"
              >
                <div
                  className={`auth-hero-dark flex h-28 items-center justify-between bg-gradient-to-br ${item.gradient} p-4 text-white`}
                >
                  <div>
                    <span className="font-mono block text-[10px] uppercase tracking-[0.2em] text-white/75">
                      {item.key}
                    </span>
                    <p className="font-display mt-1 text-base font-semibold text-white">
                      {item.label}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#181615] group-hover:text-[#C84B31]">
                      {item.sample}
                    </p>
                    <p className="truncate text-xs text-[#5C554E]">{item.venue}</p>
                  </div>
                  <span className="font-mono shrink-0 text-xs font-semibold text-[#181615] tabular-nums">
                    {formatCurrency(item.price)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Platform Features Grid */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
            Engineered End-to-End
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#181615] sm:text-3xl">
            Built for effortless bookings &amp; airtight gate control
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_HIGHLIGHTS.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-[#E5DDD0] bg-white p-5 transition-colors hover:border-[#D8CEBE]"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${feature.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-display mt-4 text-lg font-semibold text-[#181615]">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5C554E]">{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works + Admin Operations Spotlight */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5DDD0] bg-white p-6 lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
            How It Works
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#181615]">
            From discovery to venue door in three steps
          </h2>

          <div className="mt-6 space-y-4">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-4 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-4"
              >
                <span className="font-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#181615] text-xs font-bold text-[#FAF7F2]">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#181615]">{item.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#5C554E]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-hero-dark flex flex-col justify-between rounded-2xl border border-[#363029] bg-[#181615] p-6 text-[#FAF7F2] lg:col-span-5">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#E5DDD0]">
              <BarChart3 className="h-3.5 w-3.5 text-[#E88A73]" />
              Admin Studio Included
            </span>
            <h2 className="font-display text-2xl leading-snug font-semibold text-white">
              Real-time Box Office telemetry &amp; Gate QR scanner
            </h2>
            <p className="text-sm leading-relaxed text-[#B9B0A6]">
              Monitor net revenue in ₹, seat occupancy, waitlist demand, promo coupon ROI, CSV exports, and camera/photo QR validation from one command workspace.
            </p>
            <ul className="space-y-2 text-xs text-[#E5DDD0]">
              <li className="flex items-center gap-2">
                <Ticket className="h-3.5 w-3.5 text-[#E88A73]" />
                Cloudinary event banners &amp; one-click seat replenishment
              </li>
              <li className="flex items-center gap-2">
                <QrCode className="h-3.5 w-3.5 text-[#E88A73]" />
                Live Gate Seat Map highlighting verified vs counterfeit scans
              </li>
            </ul>
          </div>

          <div className="mt-6 border-t border-dashed border-white/20 pt-5">
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24]"
            >
              Open Box Office Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Curtain Call CTA */}
      <section className="rounded-2xl border border-[#E5DDD0] bg-[#F2EDE4]/80 px-6 py-10 text-center sm:px-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#C84B31]">
          Ready When You Are
        </p>
        <h2 className="font-display mt-2 text-3xl font-semibold text-[#181615]">
          Take your seat at tonight&apos;s performance.
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#5C554E]">
          Create a patron account in seconds or jump right in using demo access on the sign-in page.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C84B31] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24]"
          >
            Create Free Account
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8CEBE] bg-white px-6 py-3 text-sm font-semibold text-[#181615] transition-colors hover:border-[#181615]"
          >
            Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
