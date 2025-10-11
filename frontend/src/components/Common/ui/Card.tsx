import type { PropsWithChildren, ReactNode } from 'react';

type CardProps = PropsWithChildren<{ className?: string; role?: string; ariaLabel?: string }>; 
export function Card({ children, className = '', role, ariaLabel }: CardProps) {
  return (
    <section
      role={role}
      aria-label={ariaLabel}
      className={`bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-emerald-300 transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 hover:border-emerald-400 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, actions, className = '' }: { title?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={`flex items-center justify-between px-4 pt-4 pb-2 ${className}`}>
      {title ? <h2 className="text-lg font-semibold text-gray-800">{title}</h2> : <div />}
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function CardBody({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <div className={`px-4 pb-4 ${className}`}>{children}</div>;
}