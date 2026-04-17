import React, { useState } from 'react';
import { SOURCES, MASTERS } from '../data/hub';
import { Card, SectionTitle, Icon } from '../components/ui';

// Group sources into clusters
const CLUSTERS = [
  { key: 'brand_hq', label: 'Brand HQ', color: 'viled-gold', desc: 'Official brand communications — highest trust' },
  { key: 'pr_agency', label: 'PR & Agency', color: 'viled-purple', desc: 'External PR partners' },
  { key: 'media', label: 'Media', color: 'sky-500', desc: 'Journalists, publications, editors' },
  { key: 'internal', label: 'Internal', color: 'emerald-500', desc: 'Sales, Logistics, Retail, CRM' },
  { key: 'unreliable', label: 'Unreliable / Digest', color: 'red-500', desc: 'Low reliability — verify twice' },
];

function clusterOf(source) {
  if (source.type === 'brand_hq') return 'brand_hq';
  if (source.type === 'pr_agency') return 'pr_agency';
  if (source.type === 'media') return 'media';
  if (['retail', 'logistics', 'sales', 'crm', 'marketing', 'buying', 'management'].includes(source.type)) return 'internal';
  if (source.classification === 'Unreliable' || source.classification === 'Needs verification' || source.type === 'digest' || source.type === 'other') return 'unreliable';
  return 'internal';
}

function reliabilityColor(r) {
  if (r >= 80) return { bg: 'bg-emerald-500', text: 'text-emerald-400', ring: 'ring-emerald-500/30' };
  if (r >= 50) return { bg: 'bg-blue-500', text: 'text-blue-400', ring: 'ring-blue-500/30' };
  if (r >= 20) return { bg: 'bg-amber-500', text: 'text-amber-400', ring: 'ring-amber-500/30' };
  return { bg: 'bg-red-500', text: 'text-red-400', ring: 'ring-red-500/30' };
}

export default function SourceMap() {
  const [selectedId, setSelectedId] = useState(SOURCES[0].id);
  const selected = SOURCES.find(s => s.id === selectedId);

  // count items per source this week
  const countsBySource = MASTERS.reduce((acc, m) => {
    acc[m.source] = (acc[m.source] || 0) + 1;
    return acc;
  }, {});

  // group sources by cluster
  const clustered = CLUSTERS.map(c => ({
    ...c,
    sources: SOURCES.filter(s => clusterOf(s) === c.key),
  }));

  // recent activity for selected source
  const recentForSelected = MASTERS
    .filter(m => m.source === selected?.id)
    .sort((a, b) => b.id.localeCompare(a.id));

  return (
    <div className="p-6 max-w-[1700px]">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-ink-500">Source intelligence · {SOURCES.length} active sources</div>
          <h1 className="serif text-3xl text-ink-100 mt-1">Source Map</h1>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-500">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Trusted ≥80</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span>Standard 50-79</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>Needs verif 20-49</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>Unreliable &lt;20</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        {/* Left: clusters map */}
        <div className="col-span-8 space-y-4">
          {clustered.map(cluster => (
            <Card key={cluster.key} className="p-4">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full bg-${cluster.color}`}></div>
                    <h3 className="text-sm font-medium text-ink-100">{cluster.label}</h3>
                    <span className="mono text-[10px] text-ink-500">{cluster.sources.length}</span>
                  </div>
                  <div className="text-[11px] text-ink-500 mt-0.5">{cluster.desc}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {cluster.sources.map(s => {
                  const rc = reliabilityColor(s.reliability);
                  const weekCount = countsBySource[s.id] || 0;
                  const isSelected = selectedId === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={`text-left p-3 rounded-md border transition-all ${
                        isSelected
                          ? 'bg-ink-800 border-viled-gold/40'
                          : 'bg-ink-900 border-ink-800 hover:border-ink-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-ink-100 truncate leading-tight">{s.name}</div>
                          <div className="text-[10px] text-ink-500 mt-0.5 capitalize">{s.type.replace(/_/g, ' ')}</div>
                        </div>
                        <div className={`w-8 h-8 rounded-full ${rc.bg}/15 ring-2 ${rc.ring} flex items-center justify-center flex-shrink-0`}>
                          <span className={`text-[10px] mono ${rc.text} font-semibold`}>{s.reliability}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-ink-500 mono">{s.volume_90d} × 90d</span>
                        {weekCount > 0 && (
                          <span className="badge bg-blue-500/15 text-blue-400">+{weekCount} this week</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>

        {/* Right: detail */}
        <div className="col-span-4">
          {selected && <SourceDetail source={selected} items={recentForSelected} />}
        </div>
      </div>
    </div>
  );
}

function SourceDetail({ source, items }) {
  const rc = reliabilityColor(source.reliability);

  // simple sparkline-like bar chart of 90-day volume (synthetic distribution)
  const bars = [3, 5, 2, 4, 7, 4, 3, 6, 5, 4, 3, 7].map(v => Math.round(v * (source.volume_90d / 54)));

  return (
    <Card className="p-5 sticky top-6">
      <div className="flex items-start gap-3 mb-4">
        <div className={`w-14 h-14 rounded-full ${rc.bg}/15 ring-2 ${rc.ring} flex items-center justify-center flex-shrink-0`}>
          <span className={`serif text-xl ${rc.text} font-semibold`}>{source.reliability}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="mono text-[10px] text-ink-500">{source.id}</div>
          <h3 className="serif text-lg text-ink-100 leading-tight mt-0.5">{source.name}</h3>
          <div className="text-[11px] text-ink-500 mt-1 capitalize">{source.type.replace(/_/g, ' ')} · {source.classification}</div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <Stat label="Volume 90d" value={source.volume_90d} />
        <Stat label="Approval rate" value={`${Math.round(source.approval_rate * 100)}%`} tone={source.approval_rate > 0.7 ? 'good' : source.approval_rate > 0.4 ? 'mid' : 'bad'} />
        <Stat label="Missing info" value={`${Math.round(source.missing_rate * 100)}%`} tone={source.missing_rate < 0.1 ? 'good' : source.missing_rate < 0.2 ? 'mid' : 'bad'} />
        <Stat label="This week" value={items.length} />
      </div>

      {/* Sparkline */}
      <div className="mb-4">
        <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">90-day activity</div>
        <div className="flex items-end gap-1 h-12">
          {bars.map((h, i) => (
            <div key={i} className={`flex-1 ${rc.bg}/40 rounded-sm`} style={{ height: `${Math.max(10, (h / Math.max(...bars)) * 100)}%` }}></div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className="mb-4 text-xs">
        <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">Contact</div>
        <div className="mono text-ink-200 text-[11px] break-all">{source.contact}</div>
      </div>

      {/* Known brands */}
      {source.brands && source.brands.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-1.5">Known brands</div>
          <div className="flex flex-wrap gap-1.5">
            {source.brands.map(b => (
              <span key={b} className="text-[10px] text-ink-300 bg-ink-800 px-1.5 py-0.5 rounded">{b}</span>
            ))}
          </div>
        </div>
      )}

      {/* Recent activity */}
      {items.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-2">Recent this week</div>
          <div className="space-y-1.5">
            {items.slice(0, 5).map(m => (
              <div key={m.id} className="text-[11px] border-l-2 border-ink-800 pl-2 py-0.5">
                <div className="mono text-[9px] text-ink-500">{m.id}</div>
                <div className="text-ink-200 leading-snug line-clamp-1">{m.title}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-4 pt-3 border-t border-ink-800">
        <button className="btn-ghost flex-1 justify-center text-[10px]"><Icon.External className="w-3 h-3" /> Contact</button>
        <button className="btn-ghost flex-1 justify-center text-[10px]"><Icon.Edit className="w-3 h-3" /> Edit</button>
      </div>
    </Card>
  );
}

function Stat({ label, value, tone = 'neutral' }) {
  const toneCls = {
    good: 'text-emerald-400',
    mid: 'text-amber-400',
    bad: 'text-red-400',
    neutral: 'text-ink-100',
  }[tone];
  return (
    <div className="bg-ink-900 border border-ink-800 rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-ink-500">{label}</div>
      <div className={`serif text-lg mt-0.5 ${toneCls}`}>{value}</div>
    </div>
  );
}
