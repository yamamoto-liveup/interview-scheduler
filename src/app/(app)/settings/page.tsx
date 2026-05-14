import { createClient } from '@/lib/supabase/server'
import { SettingsView } from './settings-view'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const [{ data: profile }, { data: googleToken }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user?.id ?? '').single(),
    supabase.from('google_calendar_tokens').select('id').eq('user_id', user?.id ?? '').single(),
  ])

  return <SettingsView profile={profile} isGoogleConnected={!!googleToken} />
}
