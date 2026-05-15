import { Sidebar } from '@/components/layout/sidebar'
import { BottomNav } from '@/components/layout/bottom-nav'
import { ProgressBar } from '@/components/layout/progress-bar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-gray-50">
      <ProgressBar />
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <main className="flex-1 overflow-auto pb-16 md:pb-0">{children}</main>
      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  )
}
