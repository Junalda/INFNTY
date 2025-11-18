import { Sidebar } from '../../components/shell/Sidebar';
import { TopNav } from '../../components/shell/TopNav';

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <TopNav />
      <div className="mx-auto flex max-w-6xl gap-6 px-6 py-8">
        <Sidebar variant="member" />
        <section className="flex-1 space-y-6">{children}</section>
      </div>
    </div>
  );
}
