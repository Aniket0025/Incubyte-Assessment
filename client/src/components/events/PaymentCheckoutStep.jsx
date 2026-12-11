import { useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  Lock,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'netbanking', label: 'Bank', icon: Landmark },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
];

export default function PaymentCheckoutStep({
  event,
  ticketCount,
  selectedSeats = [],
  onBack,
  onPay,
  isProcessing,
  error,
}) {
  const [method, setMethod] = useState('card');
  const [cardHolder, setCardHolder] = useState('Box Office Patron');
  const [cardLast4, setCardLast4] = useState('4242');
  const [upiId, setUpiId] = useState('patron@okicici');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [walletProvider, setWalletProvider] = useState('MarqueePay');
  const [simulateOutcome, setSimulateOutcome] = useState('success');

  const totalAmount = event.ticketPrice * ticketCount;

  const handleSubmit = (e) => {
    e.preventDefault();
    onPay({
      eventId: event._id,
      ...(selectedSeats.length > 0 ? { seatNumbers: selectedSeats } : { tickets: ticketCount }),
      method,
      cardHolder,
      cardLast4,
      upiId,
      bankName,
      walletProvider,
      simulateOutcome,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2.5 text-sm text-[#9E2A2B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Order Summary */}
      <div className="flex items-center justify-between rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-[#181615]">{event.name}</p>
          <p className="font-mono mt-0.5 text-[11px] text-[#5C554E] tabular-nums">
            {ticketCount} {ticketCount === 1 ? 'seat' : 'seats'}
            {selectedSeats.length > 0 ? ` (${selectedSeats.join(', ')})` : ''}
          </p>
        </div>
        <div className="text-right">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
            Total Due
          </span>
          <span className="font-mono text-xl font-semibold text-[#181615] tabular-nums">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      {/* Method Tabs */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
          Select Simulated Method
        </span>
        <div className="mt-1.5 grid grid-cols-4 gap-2">
          {PAYMENT_METHODS.map((item) => {
            const Icon = item.icon;
            const active = method === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethod(item.id)}
                className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#C84B31] bg-[#C84B31]/10 text-[#C84B31]'
                    : 'border-[#E5DDD0] bg-white text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Method Details */}
      {method === 'card' && (
        <div className="space-y-3 rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#181615]">Demo Card Details</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCardLast4('4242');
                  setSimulateOutcome('success');
                }}
                className="font-mono rounded border border-[#1E4D3B]/30 bg-[#F4FAF7] px-2 py-0.5 text-[10px] font-semibold text-[#1E4D3B]"
              >
                Visa •••• 4242
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardLast4('0002');
                  setSimulateOutcome('decline');
                }}
                className="font-mono rounded border border-[#9E2A2B]/30 bg-[#FFF8F8] px-2 py-0.5 text-[10px] font-semibold text-[#9E2A2B]"
              >
                Decline •••• 0002
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pay-card-holder" className="block text-[11px] font-semibold text-[#5C554E]">
                Cardholder Name
              </label>
              <input
                id="pay-card-holder"
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-1.5 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pay-card-last4" className="block text-[11px] font-semibold text-[#5C554E]">
                Card Last 4 Digits
              </label>
              <input
                id="pay-card-last4"
                type="text"
                maxLength={4}
                pattern="\d{4}"
                required
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="font-mono mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-1.5 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {method === 'upi' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-upi" className="block text-[11px] font-semibold text-[#5C554E]">
            UPI ID
          </label>
          <input
            id="pay-upi"
            type="text"
            required
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="name@okicici"
            className="font-mono mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>
      )}

      {method === 'netbanking' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-bank" className="block text-[11px] font-semibold text-[#5C554E]">
            Select Partner Bank
          </label>
          <select
            id="pay-bank"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="HDFC Bank">HDFC Bank</option>
            <option value="ICICI Bank">ICICI Bank</option>
            <option value="State Bank of India">State Bank of India</option>
            <option value="Axis Bank">Axis Bank</option>
          </select>
        </div>
      )}

      {method === 'wallet' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-wallet" className="block text-[11px] font-semibold text-[#5C554E]">
            Wallet Provider
          </label>
          <select
            id="pay-wallet"
            value={walletProvider}
            onChange={(e) => setWalletProvider(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="MarqueePay">MarqueePay Balance</option>
            <option value="Apple Pay">Apple Pay</option>
            <option value="Google Pay">Google Pay</option>
          </select>
        </div>
      )}

      {/* Simulation Outcome Toggle */}
      <div className="flex items-center justify-between rounded-lg border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-3.5 py-2 text-xs">
        <span className="font-medium text-[#5C554E]">Gateway Simulation Mode:</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSimulateOutcome('success')}
            className={`rounded px-2 py-0.5 font-semibold ${
              simulateOutcome === 'success'
                ? 'bg-[#1E4D3B] text-white'
                : 'text-[#5C554E] hover:text-[#181615]'
            }`}
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setSimulateOutcome('decline')}
            className={`rounded px-2 py-0.5 font-semibold ${
              simulateOutcome === 'decline'
                ? 'bg-[#9E2A2B] text-white'
                : 'text-[#5C554E] hover:text-[#181615]'
            }`}
          >
            Decline
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isProcessing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button
          type="submit"
          disabled={isProcessing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#C84B31] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
        >
          <Lock className="h-3.5 w-3.5" />
          {isProcessing
            ? 'Processing Payment...'
            : `Pay ${formatCurrency(totalAmount)} & Confirm`}
        </button>
      </div>
    </form>
  );
}
