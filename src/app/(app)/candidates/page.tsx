import { createClient } from '@/lib/supabase/server'
import { CandidatesList } from './candidates-list'

export default async function CandidatesPage() {
  const supabase = await createClient()
  const [{ data: candidates }, { data: profiles }] = await Promise.all([
    supabase.from('candidates').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*'),
  ])

  return <CandidatesList candidates={candidates ?? []} profiles={profiles ?? []} />
}
