import React from 'react';
const Card = ({ children, className = '' }) => (
  <div className={`rounded-lg border border-white/10 bg-surface/95 p-6 shadow-xl shadow-black/20 transition duration-200 hover:-translate-y-1 hover:border-highlight/45 hover:shadow-highlight/10 ${className}`}>
    {children}
  </div>
);

const Button = ({ children, variant = 'primary', className = '', ...props }) => {
  const variants = {
    primary: 'bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25',
    secondary: 'bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/25',
    outline: 'bg-transparent border border-highlight/60 text-textwhite hover:bg-highlight/10 hover:border-highlight',
    danger: 'bg-red-600 hover:bg-red-500 text-white',
  };

  return (
    <button
      className={`rounded-lg px-6 py-3 font-semibold transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

const IconButton = ({ label, children, className = '', ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-surface/90 text-textwhite shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-0.5 hover:border-highlight/70 hover:bg-highlight/10 focus:outline-none focus:ring-2 focus:ring-highlight/40 ${className}`}
    {...props}
  >
    {children}
  </button>
);

const Modal = ({ open, onClose, icon: Icon, title, children, action }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div
        className="modal-panel w-full max-w-lg rounded-lg border border-white/10 bg-surface p-6 text-textwhite shadow-2xl shadow-black/40"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="soft-pulse flex h-12 w-12 items-center justify-center rounded-lg bg-highlight/10 text-highlight">
                <Icon size={24} />
              </div>
            )}
            <h3 id="modal-title" className="text-xl font-bold">{title}</h3>
          </div>
          <button
            type="button"
            aria-label="Close popup"
            className="rounded-lg px-3 py-1 text-2xl leading-none text-muted transition hover:bg-white/10 hover:text-textwhite"
            onClick={onClose}
          >
            x
          </button>
        </div>
        <div className="text-muted">{children}</div>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
};

const Header = ({ title, subtitle }) => (
  <div className="mb-6 rounded-lg border border-white/10 bg-surface/95 p-6 text-textwhite shadow-xl shadow-black/25">
    <h1 className="text-3xl font-bold">{title}</h1>
    {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
  </div>
);

const StatBox = ({ label, value, icon: Icon, color = 'indigo' }) => (
  <Card className="border-l-4" style={{ borderLeftColor: color === 'red' ? '#ef4444' : color === 'green' ? '#10b981' : '#00E5FF' }}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold text-textwhite">{value}</p>
      </div>
      {Icon && <Icon className="text-highlight opacity-60" size={40} />}
    </div>
  </Card>
);

export { Card, Button, Header, StatBox, IconButton, Modal };
