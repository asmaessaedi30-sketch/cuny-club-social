import React, { useState } from 'react';
import type { EcosystemUser } from '../data/ecosystemStore';
import { resolveDesignatedDashboard } from '../utils/rbac';

const accounts = [
  { label: 'Student', role: 'MEMBER', detail: 'Browse campus clubs and events' },
  { label: 'Club Leader', role: 'LEADER', detail: 'Manage the sample club' },
  { label: 'Administrator', role: 'ADMIN', detail: 'Review requests across clubs' },
] as const;

const dashboards = {
  'student-discovery': {
    title: 'Student Discovery',
    items: [
      { title: 'Photography Club', detail: 'Explore the club and its upcoming activities.' },
      { title: 'Campus photo walk', detail: 'Browse a sample event in the campus calendar.' },
    ],
  },
  'leader-portal': {
    title: 'Leader Workspace',
    items: [
      { title: 'Photography Club roster', detail: '4 sample members in your assigned club.' },
      { title: 'Join requests', detail: '2 sample requests awaiting club review.' },
    ],
  },
  'admin-portal': {
    title: 'Admin Portal',
    items: [
      { title: 'Budget review', detail: 'Review sample requests from the Photography and Book Clubs.' },
      { title: 'Club oversight', detail: 'View sample rosters across both clubs.' },
    ],
  },
};

export function PresentationDemo({ onExit }: { onExit: () => void }) {
  const [account, setAccount] = useState<(typeof accounts)[number]>();
  let dashboard;
  if (account) {
    const sampleUser: EcosystemUser = {
      userId: 'presentation-sample',
      name: account.label,
      email: 'sample@example.test',
      roleLayer: account.role,
      title: account.label,
      departmentOrMajor: 'Sample account',
      avatarInitials: 'DE',
      associatedClubName: account.role === 'LEADER' ? 'Photography Club' : undefined,
    };
    dashboard = dashboards[resolveDesignatedDashboard(sampleUser).targetRoute];
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold text-indigo-800">Club Social Hub demo</span>
          <button type="button" onClick={onExit} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">
            Back to Hub
          </button>
        </header>
        <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-slate-950">{dashboard?.title ?? 'Choose a sample account'}</h1>
            <p className="text-sm text-slate-600">Presentation preview. All accounts and records shown here are samples.</p>
          </div>
          {dashboard ? (
            <>
              <ul className="grid gap-3 sm:grid-cols-2">
                {dashboard.items.map((item) => (
                  <li key={item.title} className="space-y-1 rounded-xl border border-slate-200 p-4">
                    <h2 className="font-semibold text-slate-900">{item.title}</h2>
                    <p className="text-sm text-slate-600">{item.detail}</p>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => setAccount(undefined)} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">
                Choose another sample account
              </button>
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {accounts.map((option) => (
                <button key={option.role} type="button" onClick={() => setAccount(option)} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-600 hover:bg-indigo-50">
                  <span className="font-semibold text-slate-900">{option.label}</span>
                  <span className="text-sm text-slate-600">{option.detail}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
