import React from 'react';
import { METRICS, MASTERS, WEEK, atRisk, pendingApproval, PEOPLE } from '../data/hub';
import { Card, SectionTitle, UrgencyBadge, LayerBadge, QueueChip, Icon, Avatar, DeadlineText } from '../components/ui';

function Metric({ label, value, sub, tone = 'neutral' }) {
  const toneCls = {
    neutral: 'text-ink-100',
    up: 'text-emerald-400',
    down: 'text-red-400',
    warn: 'text-amber-400',
  }[tone];
  return (
    <Card className="p-4">
      <div className="text-[10px] uppercase tracking-wider text-ink-500">{label}</div>
      <div className={`text-2xl serif mt-1 ${toneCls}`}>{value}</div>
      {sub && <div className="text-[11px] text-ink-500 mt-1">{sub}</div>}
    </Card>
  );
}

function Bar({ label, count, total, color = 'bg-viled-gold' }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-ink-300">{label}</span>
        <span className="mono text-ink-400">{count}</span>
      </div>
      <div className="h-1.5 bg-ink-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }}></div>
      </div>
    </div>
  );
}

export default function ManagerDashboard() {
  const pending = pendingApproval();
  const risk = atRisk();

  // distribution
  const byQueue = MASTERS.reduce((acc, m) => {
    if (m.intake_status === 'Archived') return acc;
    acc[m.queue] = (acc[m.queue] || 0) + 1;
    return acc;
  }, {});
  const totalActive = Object.values(byQueue).reduce((a, b) => a + b, 0);

  // top 5 by combined score = (6-urgency) + commercial + image
  const top5 = [...MASTERS]
    .filter(m => m.intake_status !== 'Archived')
    .map(m => ({ ...m, score: (6 - m.urgency) + m.commercial_importance + m.image_importance }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const crisisItems = MASTERS.filter(m => m.crisis_flag);

  return (
    <div className="p-6 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-ink-500">Leadership · {WEEK.label}</div>
          <h1 className="serif text-3xl text-ink-100 mt-1">Manager Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <Avatar personKey="CEO" />
          <Avatar personKey="CMO" />
          <Avatar personKey="HUB_EDITOR" />
          <div className="text-xs text-ink-500 ml-2">3 viewers now</div>
        </div>
      </div>

      {/* Crisis banner */}
      {crisisItems.length > 0 && (
        <Card className="mb-6 p-4 border-red-500/40 bg-red-500/5 pulse-critical">
          <div className="flex items-start gap-3">
            <Icon.Alert className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest text-red-400">P1 Crisis</span>
                <span className="text-xs text-ink-500">escalated to CEO · {crisisItems.length} active</span>
              </div>
              {crisisItems.map(c => (
                <div key={c.id} className="mt-2 text-sm text-ink-100">
                  <span className="mono text-[10px] text-ink-500 mr-2">{c.id}</span>
                  {c.title}
                </div>
              ))}
            </div>
            <button className="btn-danger">Open brief</button>
          </div>
        </Card>
      )}

      {/* Metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        <Metric label="Intake" value={METRICS.intake} sub={`↑ ${METRICS.intake - METRICS.intake_prev} vs прошлая`} tone="up" />
        <Metric label="Published" value={METRICS.published} sub={`↓ ${METRICS.published_prev - METRICS.published} vs прошлая`} tone="down" />
        <Metric label="In work" value={METRICS.in_work} sub="across queues" />
        <Metric label="Holding" value={METRICS.holding} sub="waiting info" tone="warn" />
        <Metric label="Rejected" value={METRICS.rejected} sub="this week" />
        <Metric label="Crisis" value={METRICS.crisis} sub="P1 live" tone={METRICS.crisis > 0 ? 'down' : 'neutral'} />
        <Metric label="Avg to draft" value={`${METRICS.avg_time_to_draft_min}m`} sub="target <30m" tone="up" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Queue distribution */}
        <Card className="p-5 lg:col-span-1">
          <SectionTitle title="Распределение по очередям" subtitle={`${totalActive} активных материалов`} />
          <div className="space-y-3">
            <Bar label="Viled Media" count={byQueue.viled_media || 0} total={totalActive} color="bg-viled-purple" />
            <Bar label="SMM" count={byQueue.smm || 0} total={totalActive} color="bg-pink-500" />
            <Bar label="CRM" count={byQueue.crm || 0} total={totalActive} color="bg-emerald-500" />
            <Bar label="Internal" count={byQueue.internal || 0} total={totalActive} color="bg-ink-500" />
            <Bar label="Holding" count={byQueue.holding || 0} total={totalActive} color="bg-amber-500" />
          </div>

          <div className="border-t border-ink-800 mt-4 pt-4">
            <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-2">SLA · среднее</div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-ink-500">to Approval</div>
                <div className="mono text-ink-100 mt-0.5">{METRICS.avg_time_to_approval_h}h</div>
              </div>
              <div>
                <div className="text-ink-500">to Publish</div>
                <div className="mono text-ink-100 mt-0.5">{METRICS.avg_time_to_publish_h}h</div>
              </div>
            </div>
          </div>
        </Card>

        {/* Top 5 */}
        <Card className="p-5 lg:col-span-2">
          <SectionTitle
            title="Top-5 материалов недели"
            subtitle="combined score = urgency + commercial + reputation"
          />
          <div className="space-y-2">
            {top5.map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-md hover:bg-ink-800/50 transition-colors">
                <div className="serif text-xl text-viled-gold w-6 text-center">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="mono text-[10px] text-ink-500">{m.id}</span>
                    <UrgencyBadge level={m.urgency} />
                    <LayerBadge layer={m.content_layer_primary} />
                    <QueueChip q={m.queue} />
                  </div>
                  <div className="text-sm text-ink-100 truncate">{m.title}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="serif text-lg text-ink-100">{m.score}</div>
                  <div className="text-[10px] text-ink-500 mono">score</div>
                </div>
                <Avatar personKey={m.owner} size="sm" />
              </div>
            ))}
          </div>
        </Card>

        {/* Materials at risk */}
        <Card className="p-5 lg:col-span-2">
          <SectionTitle
            title="Materials at risk"
            subtitle={`${risk.length} матер. с близким дедлайном и pending approval`}
            action={<span className="badge bg-amber-500/15 text-amber-400">SLA watch</span>}
          />
          <table className="w-full text-xs">
            <thead>
              <tr className="text-ink-500 text-[10px] uppercase tracking-wider border-b border-ink-800">
                <th className="text-left py-2 font-medium">ID</th>
                <th className="text-left py-2 font-medium">Материал</th>
                <th className="text-left py-2 font-medium">Queue</th>
                <th className="text-left py-2 font-medium">Approver</th>
                <th className="text-right py-2 font-medium">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {risk.map(m => (
                <tr key={m.id} className="border-b border-ink-800/60 hover:bg-ink-800/30">
                  <td className="py-2.5 mono text-[10px] text-ink-500">{m.id.split('-')[2]}</td>
                  <td className="py-2.5 text-ink-100 pr-4"><div className="truncate max-w-xs">{m.title}</div></td>
                  <td className="py-2.5"><QueueChip q={m.queue} /></td>
                  <td className="py-2.5"><Avatar personKey={m.approver} size="xs" /></td>
                  <td className="py-2.5 text-right"><DeadlineText iso={m.deadline} /></td>
                </tr>
              ))}
              {risk.length === 0 && (
                <tr><td colSpan="5" className="py-6 text-center text-ink-500">Нет материалов в риске</td></tr>
              )}
            </tbody>
          </table>
        </Card>

        {/* Team load */}
        <Card className="p-5 lg:col-span-1">
          <SectionTitle title="Загрузка команды" subtitle="активные материалы на человека" />
          <div className="space-y-2.5">
            {['H_VILED', 'H_SMM', 'H_CRM', 'HUB_EDITOR', 'OPS'].map(key => {
              const load = MASTERS.filter(m => m.owner === key && m.intake_status !== 'Archived').length;
              const pendingLoad = MASTERS.filter(m => m.approver === key && m.approval_status === 'Pending').length;
              return (
                <div key={key} className="flex items-center gap-3 p-2 rounded hover:bg-ink-800/30">
                  <Avatar personKey={key} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-ink-100 truncate">{PEOPLE[key].name}</div>
                    <div className="text-[10px] text-ink-500 truncate">{PEOPLE[key].role}</div>
                  </div>
                  <div className="text-right">
                    <div className="mono text-xs text-ink-100">{load}</div>
                    {pendingLoad > 0 && <div className="text-[10px] text-amber-400 mono">{pendingLoad} pending</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
