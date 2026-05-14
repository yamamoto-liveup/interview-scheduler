import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

async function getValidAccessToken(userId: string, tokenData: {
  access_token: string; refresh_token: string; expiry_date: number
}) {
  // トークンの有効期限チェック（5分前に更新）
  if (Date.now() < tokenData.expiry_date - 5 * 60 * 1000) {
    return tokenData.access_token
  }

  // リフレッシュトークンで更新
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: tokenData.refresh_token,
      grant_type: 'refresh_token',
    }),
  })
  const newTokens = await res.json()
  if (!newTokens.access_token) throw new Error('トークン更新失敗')

  const supabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  await supabase.from('google_calendar_tokens').update({
    access_token: newTokens.access_token,
    expiry_date: Date.now() + (newTokens.expires_in ?? 3600) * 1000,
  }).eq('user_id', userId)

  return newTokens.access_token
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未認証' }, { status: 401 })

  const { days = 14, workStart = 9, workEnd = 18, slotMinutes = 60 } = await request.json().catch(() => ({}))

  // Googleトークン取得
  const { data: tokenData } = await supabase
    .from('google_calendar_tokens')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!tokenData) {
    return NextResponse.json({ error: 'Googleカレンダーが連携されていません' }, { status: 400 })
  }

  const accessToken = await getValidAccessToken(user.id, tokenData as any)

  // 対象期間
  const now = new Date()
  const timeMin = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()
  const timeMax = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days + 1).toISOString()

  // Google Calendar free/busy 取得
  const freeBusyRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin,
      timeMax,
      items: [{ id: 'primary' }],
    }),
  })
  const freeBusy = await freeBusyRes.json()
  const busyTimes: { start: string; end: string }[] = freeBusy.calendars?.primary?.busy ?? []

  // 空き枠を生成（営業時間内でbusy以外）
  const slotsToInsert: { interviewer_id: string; start_at: string; end_at: string }[] = []

  for (let i = 1; i <= days; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const dow = date.getDay()
    if (dow === 0 || dow === 6) continue // 土日スキップ

    // 営業時間内のスロット候補
    let cursor = new Date(date)
    cursor.setHours(workStart, 0, 0, 0)
    const dayEnd = new Date(date)
    dayEnd.setHours(workEnd, 0, 0, 0)

    while (cursor < dayEnd) {
      const slotStart = new Date(cursor)
      const slotEnd = new Date(cursor.getTime() + slotMinutes * 60 * 1000)
      if (slotEnd > dayEnd) break

      // busyと重複チェック
      const isBusy = busyTimes.some(b => {
        const bs = new Date(b.start).getTime()
        const be = new Date(b.end).getTime()
        return slotStart.getTime() < be && slotEnd.getTime() > bs
      })

      if (!isBusy) {
        slotsToInsert.push({
          interviewer_id: user.id,
          start_at: slotStart.toISOString(),
          end_at: slotEnd.toISOString(),
        })
      }
      cursor = slotEnd
    }
  }

  // 既存の未予約スロットを削除して新しく挿入
  await supabase.from('availability_slots')
    .delete()
    .eq('interviewer_id', user.id)
    .eq('is_booked', false)
    .gte('start_at', timeMin)

  if (slotsToInsert.length > 0) {
    await supabase.from('availability_slots').insert(slotsToInsert)
  }

  return NextResponse.json({ success: true, created: slotsToInsert.length })
}
