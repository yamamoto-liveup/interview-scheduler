import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Calendar, CheckSquare, TrendingUp } from 'lucide-react'
import { CANDIDATE_STATUS_LABELS, CANDIDATE_STATUS_COLORS, formatDateTime } from '@/lib/utils'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()

  const [
    { count: totalCandidates },
    { data: upcomingInterviews },
    { data: pendingTasks },
    { data: recentCandidates },
  ] = await Promise.all([
    supabase.from('candidates').select('*', { count: 'exact', head: true }).neq('status', 'hired').neq('status', 'rejected'),
    supabase.from('interviews')
      .select('*, candidates(name, position), profiles(name)')
      .eq('status', 'scheduled')
      .gte('start_at', new Date().toISOString())
      .order('start_at')
      .limit(5),
    supabase.from('tasks')
      .select('*, candidates(name), profiles!tasks_assigned_to_fkey(name)')
      .eq('is_done', false)
      .order('due_at', { nullsFirst: false })
      .limit(5),
    supabase.from('candidates')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  return (
    <div className="p-4 md:p-8">
      <div className="mb-4 md:mb-8">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-gray-500 mt-1 text-sm">採用状況のサマリー</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 mb-4 md:mb-8">
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">選考中の候補者</p>
                <p className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">{totalCandidates ?? 0}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">今後の面接</p>
                <p className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">{upcomingInterviews?.length ?? 0}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">未完了タスク</p>
                <p className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">{pendingTasks?.length ?? 0}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <CheckSquare className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">今週の面接</p>
                <p className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                  {upcomingInterviews?.filter(i => {
                    const d = new Date(i.start_at)
                    const now = new Date()
                    const weekEnd = new Date(now)
                    weekEnd.setDate(now.getDate() + 7)
                    return d <= weekEnd
                  }).length ?? 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Upcoming Interviews */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">今後の面接予定</CardTitle>
            <Link href="/calendar" className="text-sm text-blue-600 hover:underline">すべて見る</Link>
          </CardHeader>
          <CardContent>
            {upcomingInterviews && upcomingInterviews.length > 0 ? (
              <div className="space-y-3">
                {upcomingInterviews.map((interview: any) => (
                  <div key={interview.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex flex-col items-center justify-center text-blue-700 flex-shrink-0">
                      <span className="text-xs font-bold leading-none">
                        {new Date(interview.start_at).getDate()}
                      </span>
                      <span className="text-[10px] leading-none">
                        {new Date(interview.start_at).toLocaleDateString('ja-JP', { month: 'short' })}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {interview.candidates?.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDateTime(interview.start_at)} · {interview.profiles?.name}
                      </p>
                    </div>
                    <Badge className="bg-blue-100 text-blue-700 text-xs flex-shrink-0">
                      {interview.stage === 'first' ? '一次' : interview.stage === 'second' ? '二次' : '最終'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">面接予定はありません</p>
            )}
          </CardContent>
        </Card>

        {/* Pending Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">未完了タスク</CardTitle>
            <Link href="/tasks" className="text-sm text-blue-600 hover:underline">すべて見る</Link>
          </CardHeader>
          <CardContent>
            {pendingTasks && pendingTasks.length > 0 ? (
              <div className="space-y-3">
                {pendingTasks.map((task: any) => (
                  <div key={task.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      task.priority === 'high' ? 'bg-red-500' :
                      task.priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-400'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                      <p className="text-xs text-gray-500">
                        {task.candidates?.name && `${task.candidates.name} · `}
                        {task.due_at ? `期日: ${new Date(task.due_at).toLocaleDateString('ja-JP')}` : '期日なし'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">未完了タスクはありません</p>
            )}
          </CardContent>
        </Card>

        {/* Recent Candidates */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">最近追加した候補者</CardTitle>
            <Link href="/candidates" className="text-sm text-blue-600 hover:underline">すべて見る</Link>
          </CardHeader>
          <CardContent>
            {recentCandidates && recentCandidates.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {recentCandidates.map((candidate: any) => (
                  <Link
                    key={candidate.id}
                    href={`/candidates/${candidate.id}`}
                    className="flex items-center gap-4 py-3 hover:bg-gray-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-semibold text-sm flex-shrink-0">
                      {candidate.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{candidate.name}</p>
                      <p className="text-xs text-gray-500 truncate">{candidate.position ?? candidate.email}</p>
                    </div>
                    <Badge className={CANDIDATE_STATUS_COLORS[candidate.status as keyof typeof CANDIDATE_STATUS_COLORS]}>
                      {CANDIDATE_STATUS_LABELS[candidate.status as keyof typeof CANDIDATE_STATUS_LABELS]}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">候補者がいません</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
