import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { CandidateDetail } from './candidate-detail'

export default async function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: candidate }, { data: interviews }, { data: tasks }, { data: profiles }] = await Promise.all([
    supabase.from('candidates').select('*').eq('id', id).single(),
    supabase.from('interviews')
      .select('*, profiles!interviews_interviewer_id_fkey(name)')
      .eq('candidate_id', id)
      .order('start_at', { ascending: false }),
    supabase.from('tasks')
      .select('*, profiles!tasks_assigned_to_fkey(name)')
      .eq('candidate_id', id)
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('*'),
  ])

  if (!candidate) notFound()

  return (
    <CandidateDetail
      candidate={candidate}
      interviews={interviews ?? []}
      tasks={tasks ?? []}
      profiles={profiles ?? []}
    />
  )
}
