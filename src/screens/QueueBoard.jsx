import React, { useState } from 'react';
import { Card, UrgencyBadge, LayerBadge, Avatar, DeadlineText, QueueChip, Icon } from '../components/ui';

// Kanban-like queue board used by Viled Media / SMM / CRM screens.
// Columns = production pipeline for that queue.
export default function QueueBoard({
  title,
  subtitle,
  accent = 'viled-purple',
  items,
  columns,
  renderCardExtra,
}) {
  const [selectedId, setSelectedId] = useState(null);

  // Group items into columns by production_status mapping defined per-queue
  const grouped = columns.map(col => ({
    ...col,
    items: items.filter(col.filter),
  }));

  const selected = items.find(i => i.id === selectedId);

  return (
    <div className="p-6 max-w-[1700px]">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-ink-500">{subtitle}</div>
          <h1 className="serif text-3xl text-ink-100 mt-1">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost"><Icon.Filter className="w-3.5 h-3.5" /> Filter</button>
          <button className="btn-ghost"><Icon.Drive className="w-3.5 h-3.5" /> Open in Drive</button>
          <div className="text-xs text-ink-500 mono ml-2">{items.length} active</div>
        </div>
      </div>

      {/* Columns */}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {grouped.map((col) => (
          <div key={col.key} className="flex flex-col min-h-[70vh]">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${col.dot}`}></div>
                <span className="text-xs font-medium text-ink-200">{col.label}</span>
              </div>
              <span className="mono text-[10px] text-ink-500">{col.items.length}</span>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto scrollbar-thin pr-1">
              {col.items.map(item => (
                <QueueCard
                  key={item.id}
                  item={item}
                  onClick={() => setSelectedId(item.id)}
                  selected={selectedId === item.id}
                  accent={accent}
                  extra={renderCardExtra}
                />
              ))}
              {col.items.length === 0 && (
                <div className="border border-dashed border-ink-800 rounded-md p-4 text-center text-[11px] text-ink-600">
                  empty
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Detail drawer */}
      {selected && (
        <DetailDrawer item={selected} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

function QueueCard({ item, onClick, selected, accent, extra }) {
  const hasDraft = item.drafts && Object.keys(item.drafts).some(k => item.drafts[k]);
  const now = new Date('2026-04-17T12:00:00');
  const overdue = new Date(item.deadline) < now && item.publish_status !== 'Published';

  return (
    <Card
      hover
      onClick={onClick}
      className={`p-3 ${selected ? 'border-viled-gold/60 ring-1 ring-viled-gold/30' : ''} ${overdue ? 'border-red-500/30' : ''}`}
    >
      {/* Top row */}
      <div className="flex items-center gap-1.5 mb-2">
        <span className="mono text-[10px] text-ink-500">{item.id.split('-').slice(1).join('-')}</span>
        <UrgencyBadge level={item.urgency} />
        {overdue && <span className="badge bg-red-500/20 text-red-400">OVERDUE</span>}
      </div>

      {/* Title */}
      <div className="text-xs text-ink-100 leading-snug mb-2 line-clamp-2">{item.title}</div>

      {/* Brand + layer */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {item.brand && item.brand.slice(0, 2).map(b => (
          <span key={b} className="text-[10px] text-ink-400 bg-ink-800 px-1.5 py-0.5 rounded">{b}</span>
        ))}
        <LayerBadge layer={item.content_layer_primary} />
      </div>

      {/* Core signal (truncated) */}
      {item.core_signal && (
        <div className="text-[11px] text-ink-500 italic leading-snug mb-2 line-clamp-2">{item.core_signal}</div>
      )}

      {/* Flags */}
      <div className="flex flex-wrap gap-1 mb-2">
        {item.need_visual && <span className="badge bg-amber-500/15 text-amber-400">need visual</span>}
        {item.price_mentioned && <span className="badge bg-red-500/15 text-red-400">price check</span>}
        {item.embargo && <span className="badge bg-viled-purple/20 text-purple-300">embargo</span>}
        {item.sensitivity === 'high' && <span className="badge bg-red-500/15 text-red-400">sensitive</span>}
        {item.missing_information && item.missing_information.length > 0 && (
          <span className="badge bg-amber-500/15 text-amber-400">missing {item.missing_information.length}</span>
        )}
        {hasDraft && <span className="badge bg-emerald-500/15 text-emerald-400">draft ready</span>}
      </div>

      {extra && extra(item)}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-ink-800">
        <Avatar personKey={item.owner} size="xs" />
        <DeadlineText iso={item.deadline} />
      </div>
    </Card>
  );
}

function DetailDrawer({ item, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
      <div
        className="relative w-full max-w-2xl bg-ink-950 border-l border-ink-800 h-full overflow-y-auto scrollbar-thin fade-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-ink-950 border-b border-ink-800 px-6 py-4 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="mono text-[10px] text-ink-500">{item.id}</span>
              <UrgencyBadge level={item.urgency} />
              <LayerBadge layer={item.content_layer_primary} />
              <QueueChip q={item.queue} />
            </div>
            <h2 className="serif text-xl text-ink-100 leading-tight">{item.title}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}><Icon.X className="w-4 h-4" /></button>
        </div>

        <div className="p-6 space-y-5">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <KV label="Source" value={item.source} mono />
            <KV label="Information type" value={item.information_type} />
            <KV label="Brand" value={(item.brand || []).join(', ') || '—'} />
            <KV label="Market" value={(item.market_city || []).join(', ') || '—'} />
            <KV label="Commercial" value={`${item.commercial_importance}/5`} />
            <KV label="Reputation" value={`${item.image_importance}/5`} />
            <KV label="Owner" value={item.owner} />
            <KV label="Approver" value={item.approver} />
          </div>

          {/* Summary */}
          {item.clean_summary && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">Clean summary</div>
              <div className="text-sm text-ink-200 leading-relaxed">{item.clean_summary}</div>
            </div>
          )}

          {/* Drafts */}
          {item.drafts && (
            <div className="space-y-3">
              <div className="text-[10px] uppercase tracking-wider text-ink-500">Drafts</div>
              {item.drafts.telegram && <DraftBlock label="Telegram Viled" text={item.drafts.telegram} />}
              {item.drafts.instagram && <DraftBlock label="Instagram" text={item.drafts.instagram} />}
              {item.drafts.whatsapp && <DraftBlock label="WhatsApp · mass" text={item.drafts.whatsapp} />}
              {item.drafts.whatsapp_vip && <DraftBlock label="WhatsApp · VIP" text={item.drafts.whatsapp_vip} />}
              {item.drafts.email_subject && (
                <DraftBlock
                  label="Email CRM"
                  text={`Subject: ${item.drafts.email_subject}${item.drafts.email_body ? '\n\n' + item.drafts.email_body : ''}`}
                />
              )}
              {item.drafts.journal_angle && <DraftBlock label="Digital Journal · angle" text={item.drafts.journal_angle} />}
              {item.drafts.internal && <DraftBlock label="Internal memo" text={item.drafts.internal} />}
            </div>
          )}

          {/* Missing info */}
          {item.missing_information && item.missing_information.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1.5">Missing information</div>
              <ul className="text-xs text-ink-200 space-y-1">
                {item.missing_information.map((x, i) => <li key={i} className="flex gap-2"><span className="text-amber-400">•</span>{x}</li>)}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button className="btn-success flex-1 justify-center"><Icon.Check className="w-3.5 h-3.5" /> Approve</button>
            <button className="btn-ghost"><Icon.Edit className="w-3.5 h-3.5" /> Request edits</button>
            <button className="btn-danger"><Icon.X className="w-3.5 h-3.5" /> Reject</button>
            <button className="btn-ghost"><Icon.Drive className="w-3.5 h-3.5" /> Drive</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KV({ label, value, mono }) {
  return (
    <div className="border-l-2 border-ink-800 pl-2.5">
      <div className="text-[10px] text-ink-500 uppercase tracking-wider">{label}</div>
      <div className={`text-xs text-ink-100 mt-0.5 ${mono ? 'mono' : ''}`}>{value}</div>
    </div>
  );
}

function DraftBlock({ label, text }) {
  return (
    <div className="border border-ink-800 rounded-md overflow-hidden">
      <div className="bg-ink-900 px-3 py-1.5 text-[10px] uppercase tracking-wider text-ink-400 border-b border-ink-800 flex items-center justify-between">
        <span>{label}</span>
        <span className="mono">{text.length} ch</span>
      </div>
      <pre className="p-3 text-xs text-ink-200 whitespace-pre-wrap font-sans leading-relaxed">{text}</pre>
    </div>
  );
}
