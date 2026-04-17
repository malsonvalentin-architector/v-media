import React, { useState, useMemo } from 'react';
import { ARCHIVE } from '../data/hub';
import { Card, SectionTitle, LayerBadge, Icon } from '../components/ui';

const CHANNEL_ICON = {
  telegram: '⟶ TG',
  journal: '⟶ Journal',
  instagram: '⟶ IG',
  whatsapp: '⟶ WA',
  email: '⟶ Email',
};

export default function ArchiveBrowser() {
  const [query, setQuery] = useState('');
  const [layerFilter, setLayerFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(ARCHIVE[0]?.id);

  const brands = [...new Set(ARCHIVE.map(a => a.brand))];

  const filtered = useMemo(() => {
    return ARCHIVE.filter(a => {
      if (layerFilter !== 'all' && a.layer !== layerFilter) return false;
      if (brandFilter !== 'all' && a.brand !== brandFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        return a.title.toLowerCase().includes(q) || a.tags.some(t => t.includes(q)) || a.brand.toLowerCase().includes(q);
      }
      return true;
    });
  }, [query, layerFilter, brandFilter]);

  // tag clusters — top 10 tags by frequency
  const tagCounts = ARCHIVE.reduce((acc, a) => {
    a.tags.forEach(t => { acc[t] = (acc[t] || 0) + 1; });
    return acc;
  }, {});
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 12);

  const selected = filtered.find(a => a.id === selectedId) || filtered[0];

  return (
    <div className="p-6 max-w-[1700px]">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-ink-500">Reusable intelligence · {ARCHIVE.length} items</div>
          <h1 className="serif text-3xl text-ink-100 mt-1">Archive</h1>
        </div>
      </div>

      {/* Search + filters */}
      <Card className="p-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1 bg-ink-950 border border-ink-800 rounded px-3 py-2">
            <Icon.Search className="w-4 h-4 text-ink-500" />
            <input
              className="flex-1 bg-transparent text-sm text-ink-100 placeholder-ink-500 outline-none"
              placeholder="Семантический поиск: tags, brand, title..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && <button className="text-ink-500 hover:text-ink-200" onClick={() => setQuery('')}><Icon.X className="w-3.5 h-3.5" /></button>}
          </div>

          <select
            className="bg-ink-950 border border-ink-800 rounded px-3 py-2 text-xs text-ink-200 outline-none"
            value={layerFilter}
            onChange={e => setLayerFilter(e.target.value)}
          >
            <option value="all">All layers</option>
            <option value="Brand">Brand</option>
            <option value="Commerce">Commerce</option>
            <option value="Editorial">Editorial</option>
            <option value="Authority">Authority</option>
          </select>

          <select
            className="bg-ink-950 border border-ink-800 rounded px-3 py-2 text-xs text-ink-200 outline-none"
            value={brandFilter}
            onChange={e => setBrandFilter(e.target.value)}
          >
            <option value="all">All brands</option>
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </Card>

      <div className="grid grid-cols-12 gap-4">
        {/* List */}
        <div className="col-span-7">
          <SectionTitle title={`${filtered.length} results`} subtitle="sorted by date · reusable first" />
          <div className="space-y-2">
            {filtered.map(a => (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left ${selected?.id === a.id ? 'ring-1 ring-viled-gold/40' : ''}`}
              >
                <Card className="p-3" hover>
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="mono text-[10px] text-ink-500">{a.id}</span>
                        <LayerBadge layer={a.layer} />
                        <span className="text-[10px] text-ink-500">{a.date}</span>
                      </div>
                      <div className="text-sm text-ink-100 leading-snug mb-1.5">{a.title}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {a.tags.slice(0, 5).map(t => (
                          <span key={t} className="text-[10px] text-ink-400 bg-ink-800 px-1.5 py-0.5 rounded mono">#{t}</span>
                        ))}
                      </div>
                    </div>

                    {/* Reusable rating */}
                    <div className="flex-shrink-0 text-right">
                      <div className="flex gap-0.5 justify-end mb-1">
                        {[1, 2, 3, 4, 5].map(n => (
                          n <= a.reusable
                            ? <Icon.Star key={n} className="w-3 h-3 text-viled-gold" />
                            : <Icon.StarOutline key={n} className="w-3 h-3 text-ink-700" />
                        ))}
                      </div>
                      <div className="text-[10px] text-ink-500">reusable {a.reusable}/5</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-2.5 pt-2.5 border-t border-ink-800">
                    {a.channels.map(c => (
                      <span key={c} className="text-[10px] text-ink-400 mono">{CHANNEL_ICON[c] || c}</span>
                    ))}
                    <span className="text-[10px] text-ink-500 italic ml-auto">{a.performance}</span>
                  </div>
                </Card>
              </button>
            ))}

            {filtered.length === 0 && (
              <Card className="p-10 text-center text-ink-500 text-sm">Нет результатов по фильтру</Card>
            )}
          </div>
        </div>

        {/* Right: tag clusters + details */}
        <div className="col-span-5 space-y-4">
          {/* Tag clusters */}
          <Card className="p-4">
            <SectionTitle title="Tag clusters" subtitle="частота в архиве" />
            <div className="flex flex-wrap gap-1.5">
              {topTags.map(([tag, count]) => {
                const size = count >= 3 ? 'text-sm' : 'text-xs';
                const weight = count >= 3 ? 'text-ink-100' : 'text-ink-400';
                return (
                  <button
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className={`px-2 py-1 bg-ink-800 hover:bg-ink-700 rounded mono ${size} ${weight} transition-colors`}
                  >
                    #{tag} <span className="text-ink-500 ml-1">×{count}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Selected detail */}
          {selected && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="mono text-[10px] text-ink-500">{selected.id}</span>
                <LayerBadge layer={selected.layer} />
              </div>
              <h3 className="serif text-lg text-ink-100 leading-tight mb-3">{selected.title}</h3>

              <div className="space-y-2.5 text-xs">
                <KV label="Brand" value={selected.brand} />
                <KV label="Date published" value={selected.date} />
                <KV label="Channels" value={selected.channels.map(c => CHANNEL_ICON[c] || c).join(' · ')} mono />
                <KV label="Performance" value={selected.performance} italic />
                <div>
                  <div className="text-[10px] text-ink-500 uppercase tracking-wider mb-1.5">Reusable potential</div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map(n => (
                        n <= selected.reusable
                          ? <Icon.Star key={n} className="w-4 h-4 text-viled-gold" />
                          : <Icon.StarOutline key={n} className="w-4 h-4 text-ink-700" />
                      ))}
                    </div>
                    <span className="text-ink-200">{selected.reusable}/5</span>
                    {selected.reusable >= 4 && <span className="badge bg-viled-gold/15 text-viled-gold">Tone candidate</span>}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-ink-500 uppercase tracking-wider mb-1.5">Tags</div>
                  <div className="flex flex-wrap gap-1">
                    {selected.tags.map(t => (
                      <span key={t} className="text-[10px] mono text-ink-300 bg-ink-800 px-1.5 py-0.5 rounded">#{t}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-ink-800">
                <button className="btn-ghost flex-1 justify-center"><Icon.Drive className="w-3.5 h-3.5" /> Open in Drive</button>
                <button className="btn-primary flex-1 justify-center">Reuse as template</button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function KV({ label, value, mono, italic }) {
  return (
    <div className="flex items-start gap-2">
      <div className="text-[10px] text-ink-500 uppercase tracking-wider w-24 flex-shrink-0 mt-0.5">{label}</div>
      <div className={`text-xs text-ink-100 ${mono ? 'mono' : ''} ${italic ? 'italic' : ''}`}>{value}</div>
    </div>
  );
}
