import { Suspense } from 'react';
import { MemberDashboardShell } from '../../../components/member/MemberDashboardShell';

export default function MemberDashboardPage() {
  return (
    <Suspense fallback={<div className="rounded-3xl bg-white p-10 shadow">Loading...</div>}>
      <MemberDashboardShell />
    </Suspense>
  );
}
