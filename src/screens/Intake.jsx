import React, { useEffect, useRef, useState } from 'react';
import { Icon, UrgencyBadge, LayerBadge } from '../components/ui';
import {
  ingestRawItem, generateDraftsForChannel, routeChannels,
  getAiMode, setAiModeWithNotify, onAiModeChange, checkAiHealth,
} from '../lib/ai';

/**
 * INTAKE — the front door of Viled Hub.
 * This is where raw material (photos, video, articles, URLs, voice notes)
 * enters the system. AI ingestion parses it into a master record and
 * routes it to the right channels with ready-to-approve drafts.
 */

const STEP = {
  RAW: 'raw',
  INGESTING: 'ingesting',
  REVIEW: 'review',
  ROUTED: 'routed',
};

function fileKind(file) {
  if (!file) return 'file';
  if (file.type?.startsWith('image/')) return 'image';
  if (file.type?.startsWith('video/')) return 'video';
  if (file.type?.startsWith('audio/')) return 'audio';
  if (file.type === 'application/pdf') return 'pdf';
  return 'file';
}

function kindIcon(kind) {
  switch (kind) {
    case 'image': return Icon.Image;
    case 'video': return Icon.Video;
    case 'audio': return Icon.Mic;
    case 'url':   return Icon.Link;
    case 'text':  return Icon.Editorial;
    default:      return Icon.File;
  }
}

function humanSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1024/1024).toFixed(1)} MB`;
}

// ───────── Dropzone ─────────

function Dropzone({ onFiles }) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    onFiles(files.map(f => ({
      id: `RAW-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: fileKind(f),
      name: f.name,
      size: f.size,
      mime: f.type,
      file: f,
      created_at: new Date().toISOString(),
      status: STEP.RAW,
    })));
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files); }}
      className={`rounded-lg border-2 border-dashed transition-colors px-8 py-10 text-center cursor-pointer ${
        drag ? 'border-viled-gold bg-viled-gold/5' : 'border-ink-700 hover:border-ink-600 bg-ink-900/40'
      }`}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-col items-center gap-2">
        <div className="w-12 h-12 rounded-full bg-ink-800 border border-ink-700 flex items-center justify-center">
          <Icon.Upload className="w-6 h-6 text-viled-gold" />
        </div>
        <div className="serif text-ink-100 text-lg">Drop raw material here</div>
        <div className="text-xs text-ink-400">
          Photos, video, PDF, press-releases, voice notes — anything. AI will parse it.
        </div>
        <div className="text-[10px] text-ink-500 mt-1">or click to browse</div>
      </div>
    </div>
  );
}

// ───────── Quick inputs (URL / Text) ─────────

function QuickInputs({ onAdd }) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');

  const submitUrl = () => {
    if (!url.trim()) return;
    onAdd({
      id: `RAW-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'url',
      name: url.trim(),
      url: url.trim(),
      created_at: new Date().toISOString(),
      status: STEP.RAW,
    });
    setUrl('');
  };
  const submitText = () => {
    if (!text.trim()) return;
    onAdd({
      id: `RAW-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'text',
      name: text.slice(0, 60) + (text.length > 60 ? '…' : ''),
      text: text.trim(),
      created_at: new Date().toISOString(),
      status: STEP.RAW,
    });
    setText('');
  };

  return (
    <div className="grid md:grid-cols-2 gap-3">
      {/* URL */}
      <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon.Link className="w-4 h-4 text-viled-gold" />
          <div className="text-xs uppercase tracking-wider text-ink-400">Paste URL</div>
        </div>
        <div className="flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitUrl()}
            placeholder="https://cartier.com/press/..."
            className="flex-1 bg-ink-950 border border-ink-800 rounded px-3 py-2 text-xs text-ink-100 placeholder:text-ink-600 focus:outline-none focus:border-viled-gold/50"
          />
          <button
            onClick={submitUrl}
            className="px-3 py-2 rounded bg-ink-800 hover:bg-ink-700 text-xs text-ink-100 border border-ink-700"
          >
            Add
          </button>
        </div>
        <div className="text-[10px] text-ink-500 mt-2">
          Brand press page, Instagram post, Telegram channel, news article.
        </div>
      </div>

      {/* Text */}
      <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon.Editorial className="w-4 h-4 text-viled-gold" />
          <div className="text-xs uppercase tracking-wider text-ink-400">Paste text / press-release</div>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste press-release text, message from brand rep, or rough editor notes…"
          rows={2}
          className="w-full bg-ink-950 border border-ink-800 rounded px-3 py-2 text-xs text-ink-100 placeholder:text-ink-600 focus:outline-none focus:border-viled-gold/50 resize-none"
        />
        <button
          onClick={submitText}
          disabled={!text.trim()}
          className="mt-2 px-3 py-1.5 rounded bg-ink-800 hover:bg-ink-700 disabled:opacity-40 text-xs text-ink-100 border border-ink-700"
        >
          Add to intake
        </button>
      </div>
    </div>
  );
}

// ───────── Raw item row ─────────

function RawItemRow({ item, active, onSelect, onProcess, onRemove }) {
  const IconCmp = kindIcon(item.kind);
  const statusBadge = {
    [STEP.RAW]:        { label: 'RAW',       cls: 'bg-ink-700 text-ink-300' },
    [STEP.INGESTING]:  { label: 'INGESTING', cls: 'bg-viled-purple/20 text-purple-300' },
    [STEP.REVIEW]:     { label: 'READY',     cls: 'bg-amber-500/15 text-amber-400' },
    [STEP.ROUTED]:     { label: 'ROUTED',    cls: 'bg-emerald-500/15 text-emerald-400' },
  }[item.status];

  return (
    <div
      onClick={() => onSelect(item.id)}
      className={`group flex items-center gap-3 px-3 py-2.5 rounded border cursor-pointer transition-colors ${
        active ? 'border-viled-gold/50 bg-ink-900' : 'border-ink-800 bg-ink-900/40 hover:border-ink-700'
      }`}
    >
      <div className="w-8 h-8 rounded bg-ink-800 border border-ink-700 flex items-center justify-center flex-shrink-0">
        <IconCmp className="w-4 h-4 text-ink-300" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-ink-100 truncate">{item.name}</div>
        <div className="text-[10px] text-ink-500 mono truncate">
          {item.id} · {item.kind}{item.size ? ` · ${humanSize(item.size)}` : ''}
        </div>
      </div>
      <span className={`badge ${statusBadge.cls}`}>{statusBadge.label}</span>
      {item.status === STEP.RAW && (
        <button
          onClick={(e) => { e.stopPropagation(); onProcess(item.id); }}
          className="text-[10px] px-2 py-1 rounded bg-viled-gold/20 text-viled-gold border border-viled-gold/30 hover:bg-viled-gold/30"
          title="Run AI ingestion"
        >
          <Icon.Sparkle className="w-3 h-3 inline mr-1" />
          AI parse
        </button>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
        className="opacity-0 group-hover:opacity-100 text-ink-500 hover:text-red-400"
        title="Remove"
      >
        <Icon.X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ───────── Ingestion panel (shows AI result) ─────────

function IngestionPanel({ item, onAccept, onRegenerate }) {
  if (!item) {
    return (
      <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-10 text-center">
        <Icon.Sparkle className="w-10 h-10 mx-auto text-ink-600 mb-3" />
        <div className="serif text-ink-300 text-base">Select a raw item</div>
        <div className="text-xs text-ink-500 mt-1">
          The AI ingestion result will appear here.
        </div>
      </div>
    );
  }

  if (item.status === STEP.RAW) {
    return (
      <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-10 text-center">
        <Icon.Upload className="w-10 h-10 mx-auto text-ink-600 mb-3" />
        <div className="serif text-ink-300 text-base">Not processed yet</div>
        <div className="text-xs text-ink-500 mt-1">
          Click <span className="text-viled-gold">AI parse</span> on the item to run ingestion.
        </div>
      </div>
    );
  }

  if (item.status === STEP.INGESTING) {
    return (
      <div className="rounded-lg border border-viled-purple/40 bg-viled-purple/5 p-10 text-center">
        <div className="inline-block w-8 h-8 border-2 border-viled-purple border-t-transparent rounded-full animate-spin mb-3" />
        <div className="serif text-ink-100 text-base">AI ingestion in progress…</div>
        <div className="text-xs text-ink-400 mt-2 space-y-0.5">
          <div>• Analyzing content & extracting entities</div>
          <div>• Matching against brand registry</div>
          <div>• Scoring urgency & commercial importance</div>
          <div>• Checking for duplicates in archive</div>
          <div>• Routing to channels</div>
        </div>
      </div>
    );
  }

  // REVIEW / ROUTED
  const m = item.master;
  const routing = item.routing || [];
  return (
    <div className="rounded-lg border border-ink-800 bg-ink-900/40 overflow-hidden">
      {/* Header */}
      <div className="border-b border-ink-800 px-5 py-4 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <UrgencyBadge level={m.urgency} />
            <LayerBadge layer={m.content_layer_primary} />
            {m.brand?.map(b => (
              <span key={b} className="badge bg-ink-800 text-ink-200 border border-ink-700">{b}</span>
            ))}
            <span className="text-[10px] text-ink-500 mono ml-auto">{m.id}</span>
          </div>
          <div className="serif text-ink-100 text-lg leading-tight">{m.title}</div>
          <div className="text-xs text-ink-400 mt-1">{m.summary}</div>
        </div>
      </div>

      {/* 46-field preview */}
      <div className="px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 border-b border-ink-800">
        <FieldKV label="Information type" value={m.information_type} />
        <FieldKV label="Category" value={m.category?.join(', ')} />
        <FieldKV label="Market" value={m.market_city?.join(', ')} />
        <FieldKV label="Commercial" value={`${m.commercial_importance}/5`} />
        <FieldKV label="Image importance" value={`${m.image_importance}/5`} />
        <FieldKV label="Combined score" value={m.combined_score} emphasis />
        <FieldKV label="Embargo" value={m.embargo || '—'} />
        <FieldKV label="Source reliability" value={`${m.source_reliability}/100`} />
      </div>

      {/* Entities */}
      {m.entities && (
        <div className="px-5 py-3 border-b border-ink-800 flex flex-wrap gap-1.5">
          <span className="text-[10px] uppercase tracking-wider text-ink-500 mr-1 self-center">Detected</span>
          {m.entities.map((e, i) => (
            <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-ink-800 text-ink-300 border border-ink-700">
              {e}
            </span>
          ))}
        </div>
      )}

      {/* Duplicate check */}
      {m.duplicate_check && (
        <div className="px-5 py-2.5 border-b border-ink-800 flex items-center gap-2 text-xs">
          {m.duplicate_check.status === 'clean' ? (
            <>
              <Icon.Check className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-400">No duplicates in archive</span>
            </>
          ) : (
            <>
              <Icon.Warning className="w-4 h-4 text-amber-400" />
              <span className="text-amber-400">
                Similar archived: {m.duplicate_check.match} ({Math.round(m.duplicate_check.score*100)}% similarity)
              </span>
            </>
          )}
        </div>
      )}

      {/* Channel routing */}
      <div className="px-5 py-4">
        <div className="text-xs uppercase tracking-wider text-ink-500 mb-2 flex items-center gap-2">
          <Icon.Route className="w-3.5 h-3.5 text-viled-gold" />
          Channel routing decision
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {routing.map(r => (
            <div
              key={r.channel}
              className={`rounded border px-3 py-2.5 ${
                r.include
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-ink-800 bg-ink-900/40 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {r.include ? (
                  <Icon.Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Icon.X className="w-3.5 h-3.5 text-ink-500" />
                )}
                <span className={`text-xs font-medium ${r.include ? 'text-ink-100' : 'text-ink-500'}`}>
                  {r.channel}
                </span>
              </div>
              <div className="text-[10px] text-ink-400 mt-1 leading-snug">{r.reason}</div>
              {r.include && r.priority && (
                <div className="text-[10px] text-viled-gold mt-1 uppercase tracking-wider">
                  Priority: {r.priority}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Drafts */}
      {m.drafts && (
        <div className="px-5 py-4 border-t border-ink-800 space-y-3">
          <div className="text-xs uppercase tracking-wider text-ink-500 flex items-center gap-2">
            <Icon.Sparkle className="w-3.5 h-3.5 text-viled-gold" />
            AI-generated drafts
          </div>
          {Object.entries(m.drafts).map(([channel, draft]) => (
            <DraftPreview key={channel} channel={channel} draft={draft} />
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-ink-800 px-5 py-3 flex items-center justify-between">
        <div className="text-[10px] text-ink-500 mono flex items-center gap-2 flex-wrap">
          <SourceBadge source={m._source} />
          <span>·</span>
          <span>confidence {m.ai_confidence ?? '—'}%</span>
          {m.requires_review && <span className="text-amber-400">· needs human review</span>}
          {m._error && <span className="text-red-400" title={m._error}>· fallback triggered</span>}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onRegenerate(item.id)}
            className="px-3 py-1.5 rounded text-xs border border-ink-700 bg-ink-800 hover:bg-ink-700 text-ink-200"
          >
            <Icon.Sparkle className="w-3 h-3 inline mr-1" />
            Regenerate
          </button>
          {item.status === STEP.REVIEW && (
            <button
              onClick={() => onAccept(item.id)}
              className="px-3 py-1.5 rounded text-xs bg-viled-gold/20 hover:bg-viled-gold/30 text-viled-gold border border-viled-gold/40"
            >
              <Icon.Check className="w-3 h-3 inline mr-1" />
              Accept & send to queues
            </button>
          )}
          {item.status === STEP.ROUTED && (
            <span className="px-3 py-1.5 rounded text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Icon.Check className="w-3 h-3 inline mr-1" />
              Sent to queues
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function SourceBadge({ source }) {
  const cfg = {
    claude:         { label: 'CLAUDE · REAL',    cls: 'bg-viled-gold/20 text-viled-gold border-viled-gold/30' },
    demo:           { label: 'DEMO · LOCAL',     cls: 'bg-ink-800 text-ink-400 border-ink-700' },
    demo_fallback:  { label: 'DEMO · FALLBACK',  cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  }[source] || { label: 'AI', cls: 'bg-ink-800 text-ink-400 border-ink-700' };
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] tracking-wider ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function FieldKV({ label, value, emphasis }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-ink-500">{label}</div>
      <div className={`text-xs mt-0.5 ${emphasis ? 'text-viled-gold serif text-base' : 'text-ink-200'}`}>
        {value || '—'}
      </div>
    </div>
  );
}

function DraftPreview({ channel, draft }) {
  const channelCfg = {
    Telegram:   { icon: '✈', cls: 'border-sky-500/30 bg-sky-500/5' },
    Instagram:  { icon: '◐', cls: 'border-pink-500/30 bg-pink-500/5' },
    WhatsApp:   { icon: '✓', cls: 'border-emerald-500/30 bg-emerald-500/5' },
    Email:      { icon: '✉', cls: 'border-amber-500/30 bg-amber-500/5' },
    'Viled Media Journal': { icon: '◆', cls: 'border-viled-purple/30 bg-viled-purple/5' },
  }[channel] || { icon: '•', cls: 'border-ink-700 bg-ink-900/40' };

  return (
    <div className={`rounded border ${channelCfg.cls} px-3 py-2.5`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xs text-viled-gold">{channelCfg.icon}</span>
        <span className="text-xs font-medium text-ink-100">{channel}</span>
        {draft.length_info && (
          <span className="text-[10px] text-ink-500 ml-auto mono">{draft.length_info}</span>
        )}
      </div>
      <div className="text-xs text-ink-200 leading-relaxed whitespace-pre-wrap">
        {draft.body}
      </div>
      {draft.hashtags && (
        <div className="text-[10px] text-viled-gold mt-1.5 mono">{draft.hashtags}</div>
      )}
      {draft.cta && (
        <div className="text-[10px] text-ink-400 mt-1 italic">CTA: {draft.cta}</div>
      )}
    </div>
  );
}

// ───────── Main screen ─────────

export default function Intake() {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const selected = items.find(i => i.id === selectedId) || null;

  const addItems = (newItems) => {
    setItems(prev => {
      const next = [...newItems, ...prev];
      return next;
    });
    if (newItems[0]) setSelectedId(newItems[0].id);
  };

  const addItem = (item) => addItems([item]);

  const removeItem = (id) => {
    setItems(prev => prev.filter(i => i.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const processItem = async (id) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: STEP.INGESTING } : i));
    setSelectedId(id);

    // Simulate AI latency (feels real); real API call in production
    await new Promise(r => setTimeout(r, 1400));

    const raw = items.find(i => i.id === id) || null;
    const master = await ingestRawItem(raw);
    const routing = routeChannels(master);
    const drafts = {};
    for (const r of routing) {
      if (!r.include) continue;
      drafts[r.channel] = await generateDraftsForChannel(master, r.channel);
    }

    setItems(prev => prev.map(i =>
      i.id === id
        ? { ...i, status: STEP.REVIEW, master: { ...master, drafts }, routing }
        : i
    ));
  };

  const regenerate = async (id) => {
    const item = items.find(i => i.id === id);
    if (!item?.master) return;
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: STEP.INGESTING } : i));
    await new Promise(r => setTimeout(r, 900));
    const routing = routeChannels(item.master);
    const drafts = {};
    for (const r of routing) {
      if (!r.include) continue;
      drafts[r.channel] = await generateDraftsForChannel(item.master, r.channel, { regen: true });
    }
    setItems(prev => prev.map(i =>
      i.id === id ? { ...i, status: STEP.REVIEW, master: { ...i.master, drafts }, routing } : i
    ));
  };

  const acceptItem = (id) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: STEP.ROUTED } : i));
  };

  const stats = {
    total: items.length,
    raw: items.filter(i => i.status === STEP.RAW).length,
    review: items.filter(i => i.status === STEP.REVIEW).length,
    routed: items.filter(i => i.status === STEP.ROUTED).length,
  };

  return (
    <div className="p-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="mb-5">
        <div className="text-[10px] uppercase tracking-widest text-ink-500 mb-1">
          Intake · Front door of the hub
        </div>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="serif text-3xl text-ink-100">Intake &amp; AI Ingestion</h1>
            <p className="text-sm text-ink-400 mt-1">
              Drop raw material here. AI parses it into master records,
              routes to channels, and generates ready-to-approve drafts.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <AiModeToggle />
            <Stat label="Total" value={stats.total} />
            <Stat label="Raw" value={stats.raw} accent="text-ink-300" />
            <Stat label="Ready" value={stats.review} accent="text-amber-400" />
            <Stat label="Routed" value={stats.routed} accent="text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Inputs */}
      <div className="space-y-3 mb-5">
        <Dropzone onFiles={addItems} />
        <QuickInputs onAdd={addItem} />
      </div>

      {/* Split view */}
      <div className="grid lg:grid-cols-[380px_1fr] gap-4">
        {/* Left: raw inbox */}
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-wider text-ink-500 px-1 flex items-center justify-between">
            <span>Raw inbox</span>
            <span className="text-[10px] mono text-ink-600">{items.length} items</span>
          </div>
          {items.length === 0 && (
            <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-8 text-center">
              <Icon.Intake className="w-8 h-8 mx-auto text-ink-600 mb-2" />
              <div className="text-xs text-ink-400">Inbox is empty</div>
              <div className="text-[10px] text-ink-500 mt-1">
                Drop files, paste a URL, or add text to start.
              </div>
            </div>
          )}
          {items.map(it => (
            <RawItemRow
              key={it.id}
              item={it}
              active={selectedId === it.id}
              onSelect={setSelectedId}
              onProcess={processItem}
              onRemove={removeItem}
            />
          ))}
        </div>

        {/* Right: ingestion panel */}
        <IngestionPanel
          item={selected}
          onAccept={acceptItem}
          onRegenerate={regenerate}
        />
      </div>
    </div>
  );
}

function Stat({ label, value, accent = 'text-ink-100' }) {
  return (
    <div className="flex flex-col items-end">
      <div className={`serif text-xl leading-none ${accent}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-ink-500 mt-0.5">{label}</div>
    </div>
  );
}

// ───────── AI Mode Toggle (with health check) ─────────

function AiModeToggle() {
  const [mode, setMode] = useState(getAiMode());
  const [health, setHealth] = useState({ checking: true });

  useEffect(() => onAiModeChange(setMode), []);

  useEffect(() => {
    let mounted = true;
    checkAiHealth().then(h => mounted && setHealth({ checking: false, ...h }));
    return () => { mounted = false; };
  }, []);

  const toggle = () => {
    const next = mode === 'real' ? 'demo' : 'real';
    setAiModeWithNotify(next);
  };

  const isReal = mode === 'real';
  const canGoReal = health.available;
  const dotColor = health.checking ? 'bg-ink-500' :
    isReal && canGoReal ? 'bg-emerald-400' :
    isReal && !canGoReal ? 'bg-red-400' :
    'bg-ink-500';

  const tooltip = health.checking
    ? 'Checking AI health…'
    : isReal
      ? (canGoReal
          ? 'Calling Claude Sonnet 4.5 via Cloudflare Functions. Click to switch to demo.'
          : `Real mode selected but AI is not available (${health.reason}). Requests will fall back to demo. Click to switch.`)
      : 'Using local simulation. Click to try real Claude.';

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={toggle}
        title={tooltip}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs transition-colors ${
          isReal
            ? (canGoReal
                ? 'bg-viled-gold/10 border-viled-gold/40 text-viled-gold hover:bg-viled-gold/20'
                : 'bg-red-500/10 border-red-500/40 text-red-300 hover:bg-red-500/20')
            : 'bg-ink-800 border-ink-700 text-ink-300 hover:bg-ink-700'
        }`}
      >
        <Icon.Sparkle className="w-3.5 h-3.5" />
        <span className="font-medium">
          {isReal ? 'Real Claude' : 'Demo mode'}
        </span>
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      </button>
      {isReal && !canGoReal && !health.checking && (
        <HealthHint reason={health.reason} />
      )}
    </div>
  );
}

function HealthHint({ reason }) {
  const hints = {
    no_functions_layer: { label: 'Run ./go.sh real', color: 'text-amber-400' },
    no_api_key:         { label: 'API key missing',  color: 'text-red-400' },
    functions_not_running: { label: 'Functions down', color: 'text-red-400' },
    timeout:            { label: 'Timeout',           color: 'text-amber-400' },
  };
  const h = hints[reason] || { label: reason, color: 'text-ink-400' };
  return (
    <span className={`text-[10px] ${h.color} mono`}>⚠ {h.label}</span>
  );
}
