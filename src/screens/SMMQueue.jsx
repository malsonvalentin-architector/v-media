import React from 'react';
import { inQueue, mirrorsOf } from '../data/hub';
import QueueBoard from './QueueBoard';

export default function SMMQueue() {
  const items = [...inQueue('smm'), ...mirrorsOf('smm')];

  const columns = [
    {
      key: 'inbox',
      label: 'Inbox',
      dot: 'bg-blue-500',
      filter: m => m.production_status === 'Not_started',
    },
    {
      key: 'awaiting_visual',
      label: 'Awaiting visual',
      dot: 'bg-amber-500',
      filter: m => m.need_visual === true || m.production_status === 'Waiting_for_materials',
    },
    {
      key: 'in_production',
      label: 'In production',
      dot: 'bg-pink-500',
      filter: m => m.production_status === 'In_progress' && !m.need_visual,
    },
    {
      key: 'ready_for_approval',
      label: 'Ready for approval',
      dot: 'bg-amber-500',
      filter: m => m.production_status === 'Ready_for_approval',
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      dot: 'bg-emerald-500',
      filter: m => m.publish_status === 'Scheduled' || (m.production_status === 'Ready_to_publish' && m.publish_status !== 'Published'),
    },
  ];

  return (
    <QueueBoard
      title="SMM Queue"
      subtitle="Instagram Post · Story · Reel · Social execution"
      accent="pink-500"
      items={items}
      columns={columns}
      renderCardExtra={(item) => (
        item.drafts && item.drafts.instagram ? (
          <div className="text-[10px] text-ink-500 mono mb-1">{item.drafts.instagram.length} ch · format: {item.recommended_format || 'post'}</div>
        ) : null
      )}
    />
  );
}
