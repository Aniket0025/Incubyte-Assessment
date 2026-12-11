const TONE_CLASSES = {
  pine: 'border-[#1E4D3B]/20 bg-[#1E4D3B]/10 text-[#1E4D3B]',
  amber: 'border-[#B87314]/25 bg-[#B87314]/10 text-[#965B0A]',
  crimson: 'border-[#9E2A2B]/25 bg-[#9E2A2B]/10 text-[#9E2A2B]',
  stone: 'border-[#D8CEBE] bg-[#F2EDE4] text-[#5C554E]',
  ink: 'border-[#181615]/15 bg-[#181615] text-[#FAF7F2]',
};

export default function StatusBadge({ children, tone = 'stone', mono = false }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        mono ? 'font-mono tabular-nums' : ''
      } ${TONE_CLASSES[tone] || TONE_CLASSES.stone}`}
    >
      {children}
    </span>
  );
}
