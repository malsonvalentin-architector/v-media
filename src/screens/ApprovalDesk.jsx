import React, { useState } from 'react';
import { MASTERS, AUDIT, PEOPLE } from '../data/hub';
import { Card, SectionTitle, UrgencyBadge, LayerBadge, QueueChip, Avatar, DeadlineText, Icon } from '../components/ui';

export default function ApprovalDesk() {
  const pending = MASTERS.filter(m => m.approval_status === 'Pending');
  const [selectedId, setSelectedId] = useState(pending[0]?.id);
  const selected = pending.find(m => m.id === selectedId);

  // Group pending by approver
  const byApprover = pending.reduce((acc, m) => {
    (acc[m.approver] = acc[m.approver] || []).push(m);
    return acc;
  }, {});

  return (
    <div className="p-6 max-w-[1700px]">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-ink-500">Human-in-the-loop · {pending.length} pending</div>
          <h1 className="serif text-3xl text-ink-100 mt-1">Approval Desk</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge bg-amber-500/15 text-amber-400">{pending.filter(p => p.urgency <= 2).length} urgent</span>
          <span className="badge bg-red-500/15 text-red-400">{pending.filter(p => p.crisis_flag).length} crisis</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        {/* Left: queue of pending, grouped by approver */}
        <div className="col-span-4 space-y-4">
          {Object.entries(byApprover).map(([approver, items]) => (
            <Card key={approver} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Avatar personKey={approver} size="sm" />
                  <div className="leading-tight">
                    <div className="text-xs text-ink-100">{PEOPLE[approver]?.name || approver}</div>
                    <div className="text-[10px] text-ink-500">{PEOPLE[approver]?.role}</div>
                  </div>
                </div>
                <span className="mono text-[10px] text-ink-500">{items.length} pending</span>
              </div>

              <div className="space-y-1.5">
                {items.map(m => {
                  const overdue = new Date(m.deadline) < new Date('2026-04-17T12:00:00');
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedId(m.id)}
                      className={`w-full text-left p-2 rounded-md transition-colors ${
                        selectedId === m.id
                          ? 'bg-ink-800 border border-viled-gold/40'
                          : 'hover:bg-ink-800/50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="mono text-[9px] text-ink-500">{m.id.split('-')[2]}</span>
                        <UrgencyBadge level={m.urgency} />
                        {overdue && <span className="badge bg-red-500/20 text-red-400">OVERDUE</span>}
                      </div>
                      <div className="text-xs text-ink-100 leading-snug line-clamp-2">{m.title}</div>
                      <div className="flex items-center justify-between mt-1.5">
                        <QueueChip q={m.queue} />
                        <DeadlineText iso={m.deadline} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>

        {/* Center: detail review */}
        <div className="col-span-5">
          {selected ? <ApprovalDetail item={selected} /> : (
            <Card className="p-10 text-center text-ink-500 text-sm">Выберите материал для review</Card>
          )}
        </div>

        {/* Right: audit log */}
        <div className="col-span-3">
          <Card className="p-4 sticky top-6">
            <SectionTitle title="Audit log" subtitle="последние решения" />
            <div className="space-y-2.5">
              {AUDIT.map((a, i) => {
                const actionColor = {
                  Approved: 'text-emerald-400',
                  Rejected: 'text-red-400',
                  'Requested edits': 'text-amber-400',
                  Escalated: 'text-red-400',
                  Held: 'text-amber-400',
                }[a.action] || 'text-ink-400';
                return (
                  <div key={i} className="text-[11px] border-l-2 border-ink-800 pl-2.5 py-0.5">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Avatar personKey={a.actor} size="xs" />
                      <span className="text-ink-200">{PEOPLE[a.actor]?.name.split(' ').pop() || a.actor}</span>
                      <span className={actionColor}>{a.action}</span>
                    </div>
                    <div className="mono text-[10px] text-ink-500">{a.target}</div>
                    <div className="text-ink-500 text-[10px] leading-snug mt-0.5">{a.note}</div>
                    <div className="text-ink-600 text-[9px] mt-0.5">{a.time}</div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ApprovalDetail({ item }) {
  const draftText =
    item.drafts?.telegram ||
    item.drafts?.instagram ||
    item.drafts?.whatsapp ||
    item.drafts?.whatsapp_vip ||
    item.drafts?.internal ||
    item.drafts?.journal_angle ||
    item.drafts?.email_body ||
    '';

  const draftLabel =
    item.drafts?.telegram ? 'Telegram Viled' :
    item.drafts?.instagram ? 'Instagram' :
    item.drafts?.whatsapp ? 'WhatsApp · mass' :
    item.drafts?.whatsapp_vip ? 'WhatsApp · VIP' :
    item.drafts?.internal ? 'Internal memo' :
    item.drafts?.journal_angle ? 'Digital Journal · angle' :
    item.drafts?.email_body ? 'Email CRM' :
    '—';

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="mono text-[10px] text-ink-500">{item.id}</span>
        <UrgencyBadge level={item.urgency} />
        <LayerBadge layer={item.content_layer_primary} />
        <QueueChip q={item.queue} />
      </div>
      <h2 className="serif text-xl text-ink-100 mb-3 leading-tight">{item.title}</h2>

      <div className="grid grid-cols-4 gap-2 mb-4 text-[10px]">
        <KV label="Route" value={item.queue.replace('_', ' ')} />
        <KV label="Brand" value={(item.brand || []).join(', ') || '—'} />
        <KV label="Market" value={(item.market_city || []).join(', ') || '—'} />
        <KV label="Deadline" value={<DeadlineText iso={item.deadline} />} />
        <KV label="Commercial" value={`${item.commercial_importance}/5`} />
        <KV label="Reputation" value={`${item.image_importance}/5`} />
        <KV label="Sensitivity" value={item.sensitivity} />
        <KV label="Owner" value={PEOPLE[item.owner]?.name.split(' ')[0] || item.owner} />
      </div>

      {/* Summary */}
      <div className="mb-4">
        <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">Core signal</div>
        <div className="text-sm italic text-viled-gold/90 serif leading-relaxed">{item.core_signal}</div>
      </div>

      <div className="mb-4">
        <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">Clean summary</div>
        <div className="text-xs text-ink-200 leading-relaxed">{item.clean_summary}</div>
      </div>

      {/* Draft body */}
      {draftText && (
        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5 flex items-center justify-between">
            <span>Draft · {draftLabel}</span>
            <span className="mono text-[10px]">{draftText.length} ch</span>
          </div>
          <pre className="p-3 bg-ink-900 border border-ink-800 rounded text-xs text-ink-100 whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto scrollbar-thin">{draftText}</pre>
        </div>
      )}

      {/* Flags */}
      {(item.price_mentioned || item.embargo || item.sensitivity === 'high' || item.crisis_flag) && (
        <div className="mb-4 p-3 border border-amber-500/30 bg-amber-500/5 rounded-md">
          <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1.5 flex items-center gap-1">
            <Icon.Warning className="w-3.5 h-3.5" /> Sensitivity flags
          </div>
          <div className="text-xs text-ink-200 space-y-1">
            {item.crisis_flag && <div>• Crisis flag — требуется CEO approval и holding statement</div>}
            {item.embargo && <div>• Embargo до {new Date(item.embargo).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>}
            {item.price_mentioned && <div>• Упоминание цены — compliance check с Ops</div>}
            {item.sensitivity === 'high' && <div>• High sensitivity — лишь по одобрению approver</div>}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-ink-800">
        <button className="btn-ghost justify-center"><Icon.Drive className="w-3.5 h-3.5" /> Open Drive</button>
        <button className="btn-ghost justify-center"><Icon.Edit className="w-3.5 h-3.5" /> Request edits</button>
        <button className="btn-danger justify-center"><Icon.X className="w-3.5 h-3.5" /> Reject</button>
        <button className="btn-success justify-center"><Icon.Check className="w-3.5 h-3.5" /> Approve</button>
      </div>
      <div className="text-[10px] text-ink-500 mt-2 flex items-center gap-1.5">
        <Icon.Clock className="w-3 h-3" /> Используйте #APPROVE / #EDIT / #REJECT в комментариях Drive для быстрого action
      </div>
    </Card>
  );
}

function KV({ label, value }) {
  return (
    <div>
      <div className="text-ink-500 uppercase tracking-wider">{label}</div>
      <div className="text-ink-100 text-xs mt-0.5 truncate">{value}</div>
    </div>
  );
}
