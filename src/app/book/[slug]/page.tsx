import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { PublicBookingPage } from './public-booking-page'

export default async function BookingSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: bookingPage } = await supabase
    .from('booking_pages')
    .select('*, profiles(name, email)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!bookingPage) notFound()

  const { data: slots } = await supabase
    .from('availability_slots')
    .select('*')
    .eq('interviewer_id', bookingPage.interviewer_id)
    .eq('is_booked', false)
    .gte('start_at', new Date().toISOString())
    .order('start_at')

  return <PublicBookingPage bookingPage={bookingPage as any} slots={slots ?? []} />
}
