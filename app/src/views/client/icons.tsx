import type { Network } from '../../data/catalog';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function SocialIcon({ network }: { network: Network }) {
  if (network === 'TikTok') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="currentColor" d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.6V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5Z" />
      </svg>
    );
  }
  if (network === 'Instagram') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...S}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="currentColor" d="M13.4 21v-7.3h2.5l.4-2.9h-2.9V9c0-.8.2-1.4 1.4-1.4h1.6V5a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.1H7.7v2.9h2.6V21h3.1Z" />
    </svg>
  );
}

export type TabIconName = 'home' | 'flame' | 'heart' | 'bag';

export function TabIcon({ name, active }: { name: TabIconName; active: boolean }) {
  const fill = active ? 'currentColor' : 'none';
  switch (name) {
    case 'home':
      return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...S}><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z" fill={fill} /></svg>;
    case 'flame':
      return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...S}><path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.4-2.3-5.4-3.7-7.8-.5 1.7-1.4 2.7-2.4 3.2C12.6 7 11 4.6 8.8 3c.2 3-1.6 4.8-2.8 6.6A8 8 0 0 0 5.5 14.8C5.5 18.4 8.1 21 12 21Z" fill={fill} /></svg>;
    case 'heart':
      return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...S}><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" fill={fill} /></svg>;
    default:
      return <BagIcon filled={active} />;
  }
}

export function BagIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...S}>
      <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8Z" fill={filled ? 'currentColor' : 'none'} />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" {...S}>
      <path d="M12 21s-6-5.7-6-11a6 6 0 0 1 12 0c0 5.3-6 11-6 11Z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...S}>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4Z" />
      {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />}
    </svg>
  );
}
