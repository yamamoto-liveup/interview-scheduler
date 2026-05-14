import { createClient } from '@/lib/supabase/server'
import { CalendarView } from './calendar-view'

export default async function CalendarPage() {
  const supabase = await createClient()

  const [{ data: interviews }, { data: slots }, { data: profiles }] = await Promise.all([
    supabase.from('interviews')
      .select('*, candidates(name, position), profiles!interviews_interviewer_id_fkey(name)')
      .gte('start_at', new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString())
      .lte('start_at', new Date(new Date().getFullYear(), new Date().getMonth() + 2, 0).toISOString())
      .neq('status', 'cancelled'),
    supabase.from('availability_slots')
      .select('*, profiles(name)')
      .gte('start_at', new Date().toISOString()),
    supabase.from('profiles').select('*'),
  ])

  const { data: { user } } = await supabase.auth.getUser()

  return (
    <CalendarView
      interviews={interviews ?? []}
      slots={slots ?? []}
      profiles={profiles ?? []}
      currentUserId={user?.id ?? ''}
    />
  )
}
