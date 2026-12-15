import type { RegisterType, ReviewStatus } from '../curriculum/types';

interface RegisterBadgeProps {
  register: RegisterType;
}

const REGISTER_CONFIG: Record<RegisterType, { label: string; className: string }> = {
  standard: { label: 'Standard / Formal', className: 'badge badge-standard' },
  conversational: { label: 'Conversational', className: 'badge badge-conversational' },
  both: { label: 'Formal & Everyday', className: 'badge badge-standard' },
  slang: { label: 'Malaysian Slang', className: 'badge badge-culture' },
};

export function RegisterBadge({ register }: RegisterBadgeProps) {
  const cfg = REGISTER_CONFIG[register];
  return <span className={cfg.className}>{cfg.label}</span>;
}

export function ProvisionalBadge({ status }: { status: ReviewStatus }) {
  if (status === 'NATIVE_REVIEWED') {
    return <span className="badge badge-standard">Native Reviewed</span>;
  }
  return (
    <span
      className="badge badge-neutral"
      title="Draft content awaiting native Malaysian speaker review"
    >
      Provisional · Review Pending
    </span>
  );
}
