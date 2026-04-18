import React, { useState } from 'react';
import { WEEK, PEOPLE } from './data/hub';
import { Icon, Avatar } from './components/ui';
import ManagerDashboard from './screens/ManagerDashboard';
import Intake from './screens/Intake';
import ViledMediaQueue from './screens/ViledMediaQueue';
import SMMQueue from './screens/SMMQueue';
import CRMQueue from './screens/CRMQueue';
import ApprovalDesk from './screens/ApprovalDesk';
import ArchiveBrowser from './screens/ArchiveBrowser';
import SourceMap from './screens/SourceMap';

const TABS = [
  { id: 'dashboard', label: 'Manager Dashboard', icon: Icon.Dashboard, sub: 'Leadership view' },
  { id: 'intake', label: 'Intake', icon: Icon.Intake, sub: 'Drop raw material · AI parse' },
  { id: 'viled', label: 'Viled Media', icon: Icon.Editorial, sub: 'Editorial queue' },
  { id: 'smm', label: 'SMM', icon: Icon.SMM, sub: 'Social queue' },
  { id: 'crm', label: 'CRM', icon: Icon.CRM, sub: 'Client queue' },
  { id: 'approval', label: 'Approval Desk', icon: Icon.Approval, sub: 'Pending reviews' },
  { id: 'archive', label: 'Archive', icon: Icon.Archive, sub: 'Reusable intelligence' },
  { id: 'sources', label: 'Source Map', icon: Icon.Source, sub: 'Source intelligence' },
];

export default function App() {
  const [active, setActive] = useState('dashboard');

  return (
    <div className="min-h-screen flex bg-ink-950 text-ink-100">
      {/* Left nav */}
      <aside className="w-64 border-r border-ink-800 bg-ink-950 flex flex-col sticky top-0 h-screen">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-ink-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-ink-900 border border-viled-gold/30 flex items-center justify-center">
              <span className="serif text-viled-gold text-xl leading-none">V</span>
            </div>
            <div className="leading-tight">
              <div className="serif text-ink-100 text-lg leading-none">Viled Hub</div>
              <div className="text-[10px] text-ink-500 uppercase tracking-widest mt-0.5">Internal · v1.0</div>
            </div>
          </div>
        </div>

        {/* Week indicator */}
        <div className="px-5 py-3 border-b border-ink-800">
          <div className="text-[10px] text-ink-500 uppercase tracking-wider">Current week</div>
          <div className="text-xs text-ink-200 mt-1">{WEEK.label}</div>
          <div className="text-[10px] text-ink-500 mono mt-1">{WEEK.tz}</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto scrollbar-thin">
          {TABS.map(t => {
            const isActive = active === t.id;
            const IconCmp = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActive(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors ${
                  isActive
                    ? 'bg-ink-900 text-ink-100 border border-ink-800'
                    : 'text-ink-400 hover:bg-ink-900/50 hover:text-ink-200 border border-transparent'
                }`}
              >
                <IconCmp className={`w-4 h-4 ${isActive ? 'text-viled-gold' : ''}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium">{t.label}</div>
                  <div className="text-[10px] text-ink-500 truncate">{t.sub}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* User */}
        <div className="border-t border-ink-800 px-3 py-3">
          <div className="flex items-center gap-2.5 px-2">
            <Avatar personKey="HUB_EDITOR" />
            <div className="flex-1 min-w-0 leading-tight">
              <div className="text-xs text-ink-100 truncate">{PEOPLE.HUB_EDITOR.name}</div>
              <div className="text-[10px] text-ink-500">{PEOPLE.HUB_EDITOR.role}</div>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-x-auto">
        <div className="fade-in" key={active}>
          {active === 'dashboard' && <ManagerDashboard />}
          {active === 'intake' && <Intake />}
          {active === 'viled' && <ViledMediaQueue />}
          {active === 'smm' && <SMMQueue />}
          {active === 'crm' && <CRMQueue />}
          {active === 'approval' && <ApprovalDesk />}
          {active === 'archive' && <ArchiveBrowser />}
          {active === 'sources' && <SourceMap />}
        </div>
      </main>
    </div>
  );
}
