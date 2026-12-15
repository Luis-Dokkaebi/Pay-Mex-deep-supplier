import type { ReactNode } from 'react';

/** Marco de teléfono con isla dinámica y barra de estado. En pantallas chicas se omite el marco. */
export function PhoneFrame({ children, label = 'App Pay Mex' }: { children: ReactNode; label?: string }) {
  return (
    <div className="device" role="region" aria-label={label}>
      <div className="device-screen">
        <div className="statusbar" aria-hidden="true">
          <span className="sb-time">9:41</span>
          <span className="island" />
          <span className="sb-icons">
            <svg viewBox="0 0 18 12" width="18" height="12"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2.5" width="3" height="9.5" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></g></svg>
            <svg viewBox="0 0 16 12" width="16" height="12"><path fill="currentColor" d="M8 2.6a8.8 8.8 0 0 1 6.2 2.5l1.3-1.3A10.6 10.6 0 0 0 8 .8 10.6 10.6 0 0 0 .5 3.8l1.3 1.3A8.8 8.8 0 0 1 8 2.6Zm0 3.6a5.2 5.2 0 0 1 3.7 1.5L13 6.4a7 7 0 0 0-10 0l1.3 1.3A5.2 5.2 0 0 1 8 6.2Zm0 3.6c.5 0 1 .2 1.3.5L8 11.6l-1.3-1.3c.3-.3.8-.5 1.3-.5Z" /></svg>
            <svg viewBox="0 0 27 12" width="27" height="12"><rect x="0.5" y="0.5" width="23" height="11" rx="3.5" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor" /><rect x="25" y="4" width="1.6" height="4" rx="0.8" fill="currentColor" opacity="0.4" /></svg>
          </span>
        </div>
        <div className="device-content">{children}</div>
        <div className="home-indicator" aria-hidden="true" />
      </div>
    </div>
  );
}
