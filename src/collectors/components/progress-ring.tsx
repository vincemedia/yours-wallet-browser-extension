import { cn } from '@/lib/utils';

/**
 * The completion ring. A collection is a set to finish, and a number on its own
 * ("24 of 40") does not make that felt the way an arc closing does.
 */
export function ProgressRing({
  value,
  size = 56,
  stroke = 5,
  className,
  children,
  /** Defaults to the brand gradient; pass a tint for a collection's own colour. */
  color,
}: {
  /** 0–1 */
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
  color?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  const id = `ring-${Math.round(size)}-${Math.round(clamped * 1000)}`;

  return (
    <span
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={color ?? '#A1FF8B'} />
            <stop offset="1" stopColor={color ?? '#34D399'} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-white/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={`url(#${id})`}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          style={{
            transition: 'stroke-dashoffset var(--dur-slow) var(--ease-out-soft)',
          }}
        />
      </svg>
      {children ? <span className="absolute inset-0 flex items-center justify-center">{children}</span> : null}
    </span>
  );
}
