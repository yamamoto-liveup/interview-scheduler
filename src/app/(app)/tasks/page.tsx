import { createClient } from '@/lib/supabase/server'
import { TasksView } from './tasks-view'

export default async function TasksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: tasks }, { data: profiles }, { data: candidates }] = await Promise.all([
    supabase.from('tasks')
      .select('*, candidates(name), profiles!tasks_assigned_to_fkey(name)')
      .order('is_done')
      .order('priority', { ascending: true })
      .order('due_at', { nullsFirst: false }),
    supabase.from('profiles').select('*'),
    supabase.from('candidates').select('id, name').neq('status', 'hired').neq('status', 'rejected'),
  ])

  return (
    <TasksView
      tasks={tasks ?? []}
      profiles={profiles ?? []}
      candidates={candidates ?? []}
      currentUserId={user?.id ?? ''}
    />
  )
}
