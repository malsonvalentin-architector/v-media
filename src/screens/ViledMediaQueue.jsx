import React from 'react';
import { inQueue, mirrorsOf } from '../data/hub';
import QueueBoard from './QueueBoard';

export default function ViledMediaQueue() {
  const items = [...inQueue('viled_media'), ...mirrorsOf('viled_media')];

  const columns = [
    {
      key: 'inbox',
      label: 'Inbox',
      dot: 'bg-blue-500',
      filter: m => m.production_status === 'Not_started',
    },
    {
      key: 'in_production',
      label: 'In production',
      dot: 'bg-viled-purple',
      filter: m => m.production_status === 'In_progress' || m.production_status === 'Waiting_for_materials',
    },
    {
      key: 'ready_for_approval',
      label: 'Ready for approval',
      dot: 'bg-amber-500',
      filter: m => m.production_status === 'Ready_for_approval',
    },
    {
      key: 'approved',
      label: 'Ready to publish',
      dot: 'bg-emerald-500',
      filter: m => m.production_status === 'Ready_to_publish' && m.publish_status !== 'Published',
    },
    {
      key: 'published',
      label: 'Published',
      dot: 'bg-ink-500',
      filter: m => m.publish_status === 'Published',
    },
  ];

  return (
    <QueueBoard
      title="Viled Media Queue"
      subtitle="Editorial · Telegram · Digital Journal · Longform · Interview"
      accent="viled-purple"
      items={items}
      columns={columns}
    />
  );
}
