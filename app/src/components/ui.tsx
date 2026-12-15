import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'sim' | 'dev' | 'integ' | 'ok' | 'warn' | 'bad' | 'info';

const STATUS_TONE: Record<string, Tone> = {
  'MOTOR LOCAL': 'ok',
  SIMULACIÓN: 'sim',
  'EN DESARROLLO': 'dev',
  'REQUIERE INTEGRACIÓN': 'integ',
};

export function Badge({ children, tone = 'neutral', title }: { children: ReactNode; tone?: Tone; title?: string }) {
  return (
    <span className={`badge badge-${tone}`} title={title}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{status}</Badge>;
}

export function Card({ title, aside, children, className = '' }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || aside) && (
        <header className="card-head">
          {title && <h3>{title}</h3>}
          {aside && <div className="card-aside">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function PageHead({ title, subtitle, badges }: { title: string; subtitle: string; badges?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {badges && <div className="page-badges">{badges}</div>}
    </div>
  );
}

const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const MXN2 = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 });

export function mxn(v: number, decimals = false): string {
  return Number.isFinite(v) ? (decimals ? MXN2 : MXN).format(v) : '—';
}

export function pct(v: number, digits = 1): string {
  return Number.isFinite(v) ? `${v.toFixed(digits)}%` : '—';
}

export function Meter({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped} aria-label={label}>
      <div className="meter-fill" style={{ width: `${clamped}%` }} />
    </div>
  );
}
