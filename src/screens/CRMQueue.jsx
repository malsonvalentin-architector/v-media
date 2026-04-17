import React from 'react';
import { inQueue, mirrorsOf } from '../data/hub';
import QueueBoard from './QueueBoard';

export default function CRMQueue() {
  const items = [...inQueue('crm'), ...mirrorsOf('crm')];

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
      dot: 'bg-emerald-500',
      filter: m => m.production_status === 'In_progress',
    },
    {
      key: 'compliance',
      label: 'Compliance check',
      dot: 'bg-amber-500',
      filter: m => m.production_status === 'Ready_for_approval' && (m.price_mentioned || m.sensitivity === 'high'),
    },
    {
      key: 'ready_for_approval',
      label: 'Ready for approval',
      dot: 'bg-amber-500',
      filter: m => m.production_status === 'Ready_for_approval' && !m.price_mentioned && m.sensitivity !== 'high',
    },
    {
      key: 'scheduled',
      label: 'Scheduled / Sent',
      dot: 'bg-emerald-500',
      filter: m => m.publish_status === 'Scheduled' || m.publish_status === 'Published',
    },
  ];

  return (
    <QueueBoard
      title="CRM Queue"
      subtitle="WhatsApp · Email CRM · VIP direct communication"
      accent="emerald-500"
      items={items}
      columns={columns}
      renderCardExtra={(item) => (
        <div className="flex flex-wrap gap-1 mb-1">
          {item.drafts?.whatsapp && <span className="text-[10px] text-emerald-400">WA mass</span>}
          {item.drafts?.whatsapp_vip && <span className="text-[10px] text-viled-gold">WA VIP</span>}
          {item.drafts?.email_subject && <span className="text-[10px] text-blue-400">Email</span>}
        </div>
      )}
    />
  );
}
