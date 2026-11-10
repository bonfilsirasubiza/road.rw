import React, { useState } from 'react';

export default function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
  );
}

export function Toggle({ label, value, onChange, disabled = false }) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-3">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => !disabled && onChange && onChange(!value)}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-full ${value ? 'bg-brand-600' : 'bg-slate-200'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${value ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </label>
  );
}

export function Select({ label, value, onChange, options = [], disabled = false }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-500">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        disabled={disabled}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

export function Tabs({ children, defaultValue }) {
  const [activeTab, setActiveTab] = useState(defaultValue);
  const tabContext = { activeTab, setActiveTab };

  return (
    <div>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child) && child.type === Tab) {
          return React.cloneElement(child, { tabContext });
        }
        return child;
      })}
    </div>
  );
}

export function Tab({ children, value, tabContext }) {
  const isActive = tabContext.activeTab === value;
  return (
    <button
      type="button"
      onClick={() => tabContext.setActiveTab(value)}
      className={`px-4 py-2 text-sm font-medium border-b-2 ${isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
    >
      {children}
    </button>
  );
}

export function TabPanel({ children, value, tabContext }) {
  if (tabContext.activeTab !== value) return null;
  return <div className="mt-6">{children}</div>;
}

export function PageShell({ title, description, children }) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-brand-600 animate-spin" />
      <p className="mt-4 text-sm text-slate-400">Loading...</p>
    </div>
  );
}
