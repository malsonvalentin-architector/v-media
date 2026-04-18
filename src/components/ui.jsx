import React from 'react';
import { PEOPLE } from '../data/hub';

// ───────── Badges ─────────

export function UrgencyBadge({ level }) {
  const map = {
    1: { label: 'P1 CRITICAL', cls: 'bg-red-500/15 text-red-400 border border-red-500/30' },
    2: { label: 'P2 HIGH', cls: 'bg-amber-500/15 text-amber-400 border border-amber-500/30' },
    3: { label: 'P3 MEDIUM', cls: 'bg-blue-500/15 text-blue-400 border border-blue-500/30' },
    4: { label: 'P4 LOW', cls: 'bg-ink-700 text-ink-300 border border-ink-700' },
    5: { label: 'P5 REF', cls: 'bg-ink-800 text-ink-400 border border-ink-800' },
  };
  const cfg = map[level] || map[3];
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function LayerBadge({ layer }) {
  const map = {
    Brand: 'bg-sky-500/15 text-sky-400 border border-sky-500/30',
    Commerce: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    Editorial: 'bg-viled-purple/20 text-purple-300 border border-viled-purple/40',
    Authority: 'bg-viled-coral/20 text-orange-300 border border-viled-coral/40',
    Internal: 'bg-ink-700 text-ink-300 border border-ink-700',
  };
  return <span className={`badge ${map[layer] || map.Internal}`}>{layer}</span>;
}

export function StatusBadge({ status, type = 'intake' }) {
  const palette = {
    New: 'bg-blue-500/15 text-blue-400',
    Normalized: 'bg-blue-500/15 text-blue-400',
    Under_AI_review: 'bg-viled-purple/20 text-purple-300',
    Under_human_review: 'bg-amber-500/15 text-amber-400',
    Routed: 'bg-emerald-500/15 text-emerald-400',
    On_hold: 'bg-amber-500/15 text-amber-400',
    Rejected: 'bg-red-500/15 text-red-400',
    Archived: 'bg-ink-700 text-ink-300',
    // approval
    Not_needed: 'bg-ink-700 text-ink-400',
    Pending: 'bg-amber-500/15 text-amber-400',
    Approved: 'bg-emerald-500/15 text-emerald-400',
    // production
    Not_started: 'bg-ink-700 text-ink-400',
    In_progress: 'bg-blue-500/15 text-blue-400',
    Waiting_for_materials: 'bg-amber-500/15 text-amber-400',
    Ready_for_approval: 'bg-viled-gold/20 text-viled-gold',
    Ready_to_publish: 'bg-emerald-500/15 text-emerald-400',
    Completed: 'bg-ink-700 text-ink-400',
    // publish
    Not_scheduled: 'bg-ink-700 text-ink-400',
    Scheduled: 'bg-blue-500/15 text-blue-400',
    Published: 'bg-emerald-500/15 text-emerald-400',
    Cancelled: 'bg-red-500/15 text-red-400',
  };
  const cls = palette[status] || 'bg-ink-700 text-ink-300';
  return <span className={`badge ${cls}`}>{status.replace(/_/g, ' ')}</span>;
}

// ───────── Queue chip ─────────

export function QueueChip({ q }) {
  const map = {
    viled_media: { label: 'Viled Media', cls: 'bg-viled-purple/20 text-purple-300' },
    smm: { label: 'SMM', cls: 'bg-pink-500/15 text-pink-300' },
    crm: { label: 'CRM', cls: 'bg-emerald-500/15 text-emerald-300' },
    internal: { label: 'Internal', cls: 'bg-ink-700 text-ink-300' },
    holding: { label: 'Holding', cls: 'bg-amber-500/15 text-amber-300' },
    archive: { label: 'Archive', cls: 'bg-ink-800 text-ink-400' },
  };
  const cfg = map[q] || map.internal;
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

// ───────── Avatar ─────────

export function Avatar({ personKey, size = 'sm' }) {
  const p = PEOPLE[personKey];
  if (!p) return null;
  const sz = size === 'xs' ? 'w-5 h-5 text-[9px]' : size === 'sm' ? 'w-6 h-6 text-[10px]' : 'w-8 h-8 text-xs';
  return (
    <div className={`${sz} ${p.color} rounded-full flex items-center justify-center font-semibold text-white ring-1 ring-ink-900`} title={`${p.name} · ${p.role}`}>
      {p.avatar}
    </div>
  );
}

export function PersonLine({ personKey }) {
  const p = PEOPLE[personKey];
  if (!p) return <span className="text-ink-500">—</span>;
  return (
    <div className="flex items-center gap-2">
      <Avatar personKey={personKey} size="xs" />
      <div className="leading-tight">
        <div className="text-xs text-ink-100">{p.name}</div>
        <div className="text-[10px] text-ink-500">{p.role}</div>
      </div>
    </div>
  );
}

// ───────── Card ─────────

export function Card({ children, className = '', hover = false, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`card ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

// ───────── Section header ─────────

export function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <h2 className="text-sm font-medium text-ink-100 tracking-wide">{title}</h2>
        {subtitle && <p className="text-xs text-ink-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// ───────── Deadline ─────────

export function DeadlineText({ iso }) {
  const d = new Date(iso);
  const now = new Date('2026-04-17T12:00:00');
  const diff = (d - now) / 36e5;
  const abs = Math.abs(diff);
  const label = abs < 24
    ? `${Math.round(abs)}ч`
    : `${Math.round(abs / 24)}д`;
  const overdue = diff < 0;
  const urgent = !overdue && diff < 24;
  const cls = overdue ? 'text-red-400' : urgent ? 'text-amber-400' : 'text-ink-400';
  const prefix = overdue ? 'overdue' : 'in';
  return (
    <span className={`mono text-[10px] ${cls}`}>
      {prefix} {label}
    </span>
  );
}

// ───────── Icons (SVG, no dep) ─────────

export const Icon = {
  Dashboard: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>,
  Editorial: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M4 4h12l4 4v12H4z"/><path d="M16 4v4h4M8 12h8M8 16h5"/></svg>,
  SMM: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>,
  CRM: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M21 15a3 3 0 0 1-3 3H8l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z"/></svg>,
  Approval: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M20 6 9 17l-5-5"/></svg>,
  Archive: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/></svg>,
  Source: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><path d="M6 6 10 10M18 6 14 10M6 18 10 14M18 18 14 14"/></svg>,
  Alert: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>,
  Clock: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  Check: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}><path d="M20 6 9 17l-5-5"/></svg>,
  X: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}><path d="M18 6 6 18M6 6l12 12"/></svg>,
  Edit: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>,
  External: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>,
  Search: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>,
  Star: (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
  StarOutline: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" {...p}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
  Drive: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M7.71 3.5h8.58l5.21 9-4.29 7.5H6.79L2.5 12.5l5.21-9z"/><path d="M7.71 3.5 12 10.5l-5.5 9M21.5 12.5H10M16.29 3.5l-4.29 7"/></svg>,
  Filter: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M22 3H2l8 9.46V19l4 2v-8.54z"/></svg>,
  Warning: (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><circle cx="12" cy="12" r="10" opacity="0.15"/><path d="M12 7v6m0 3v.01" stroke="currentColor" strokeWidth="2" fill="none"/></svg>,
  Intake: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>,
  Upload: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>,
  Sparkle: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/></svg>,
  Link: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  Route: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a4 4 0 0 0 0-8H8a4 4 0 0 1 0-8h8"/></svg>,
  Image: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>,
  Video: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
  File: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>,
  Mic: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>,
  Send: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>,
};
