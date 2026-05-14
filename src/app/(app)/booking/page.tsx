import { createClient } from '@/lib/supabase/server'
import { BookingSettings } from './booking-settings'

export default async function BookingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const [{ data: bookingPages }, { data: profiles }] = await Promise.all([
    supabase.from('booking_pages').select('*, profiles(name)').order('created_at'),
    supabase.from('profiles').select('*'),
  ])

  return (
    <BookingSettings
      bookingPages={bookingPages ?? []}
      profiles={profiles ?? []}
      currentUserId={user?.id ?? ''}
    />
  )
}
