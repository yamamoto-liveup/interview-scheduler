'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { AvailabilitySlot, BookingPage } from '@/types/database'

type Props = {
  bookingPage: BookingPage & { profiles: { name: string; email: string } | null }
  slots: AvailabilitySlot[]
}

type Step = 'calendar' | 'fill-info' | 'confirmed'

const DAY_LABELS = ['日', '月', '火', '水', '木', '金', '土']

function getWeekDates(baseDate: Date): Date[] {
  const monday = new Date(baseDate)
  const day = monday.getDay()
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

function toDateStr(d: Date) {
  return d.toISOString().split('T')[0]
}

export function PublicBookingPage({ bookingPage, slots }: Props) {
  const [step, setStep] = useState<Step>('calendar')
  const [weekBase, setWeekBase] = useState(new Date())
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const weekDates = getWeekDates(weekBase)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // スロットを日付×時間でマップ化
  const slotMap: Record<string, AvailabilitySlot[]> = {}
  slots.forEach(s => {
    const key = s.start_at.split('T')[0]
    if (!slotMap[key]) slotMap[key] = []
    slotMap[key].push(s)
  })

  // 表示する時間帯を全スロットから動的に抽出
  const allTimes = Array.from(new Set(
    slots.map(s => new Date(s.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }))
  )).sort()

  function prevWeek() {
    const d = new Date(weekBase)
    d.setDate(d.getDate() - 7)
    setWeekBase(d)
  }
  function nextWeek() {
    const d = new Date(weekBase)
    d.setDate(d.getDate() + 7)
    setWeekBase(d)
  }

  function getSlotForDateAndTime(date: Date, timeStr: string): AvailabilitySlot | null {
    const dateKey = toDateStr(date)
    const daySlots = slotMap[dateKey] ?? []
    return daySlots.find(s =>
      new Date(s.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) === timeStr
    ) ?? null
  }

  async function handleBook() {
    if (!selectedSlot) return
    setLoading(true)
    try {
      let candidateId: string
      const { data: existing } = await supabase
        .from('candidates').select('id').eq('email', form.email).single()
      if (existing) {
        candidateId = existing.id
      } else {
        const { data: newCandidate } = await supabase
          .from('candidates')
          .insert({ name: form.name, email: form.email, phone: form.phone || null })
          .select().single()
        candidateId = newCandidate!.id
      }
      await supabase.from('interviews').insert({
        candidate_id: candidateId,
        slot_id: selectedSlot.id,
        interviewer_id: bookingPage.interviewer_id,
        stage: 'first',
        start_at: selectedSlot.start_at,
        end_at: selectedSlot.end_at,
      })
      await supabase.from('availability_slots').update({ is_booked: true }).eq('id', selectedSlot.id)
      setStep('confirmed')
    } catch {
      alert('予約に失敗しました。再度お試しください。')
    }
    setLoading(false)
  }

  // ── 完了画面 ──
  if (step === 'confirmed') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <CheckCircle className="w-16 h-16 text-teal-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">日程調整が完了しました</h2>
          <p className="text-gray-600 mt-4 text-lg">
            {new Date(selectedSlot!.start_at).toLocaleDateString('ja-JP', {
              year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
            })}
          </p>
          <p className="text-teal-600 font-semibold text-xl mt-1">
            {new Date(selectedSlot!.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
            {' 〜 '}
            {new Date(selectedSlot!.end_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="text-sm text-gray-500 mt-6">
            {bookingPage.profiles?.name}よりご連絡いたします。
          </p>
        </div>
      </div>
    )
  }

  // ── 情報入力画面 ──
  if (step === 'fill-info' && selectedSlot) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* ステップバー */}
        <StepBar current={2} />
        <div className="max-w-lg mx-auto px-4 py-8">
          <button
            onClick={() => setStep('calendar')}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
          >
            <ChevronLeft className="w-4 h-4" />
            日程選択に戻る
          </button>

          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6">
            <p className="text-xs text-teal-600 font-medium mb-1">選択した日時</p>
            <p className="text-teal-800 font-semibold">
              {new Date(selectedSlot.start_at).toLocaleDateString('ja-JP', {
                year: 'numeric', month: 'long', day: 'numeric', weekday: 'short'
              })}
              {'　'}
              {new Date(selectedSlot.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
              {' 〜 '}
              {new Date(selectedSlot.end_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-semibold text-gray-900">お客様情報を入力してください</h2>
            <div className="space-y-2">
              <Label>お名前 <span className="text-red-500">*</span></Label>
              <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="山田 太郎" />
            </div>
            <div className="space-y-2">
              <Label>メールアドレス <span className="text-red-500">*</span></Label>
              <Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label>電話番号</Label>
              <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="090-0000-0000" />
            </div>
            <Button
              className="w-full bg-teal-600 hover:bg-teal-700 h-12 text-base"
              onClick={handleBook}
              disabled={loading || !form.name || !form.email}
            >
              {loading ? '処理中...' : '日程調整を確定する'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ── カレンダー選択画面 ──
  const monthLabel = `${weekDates[0].getFullYear()}年${weekDates[0].getMonth() + 1}月`

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ステップバー */}
      <StepBar current={1} />

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* タイトル */}
        <div className="mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Clock className="w-4 h-4" />
            所要時間 {bookingPage.duration_minutes}分
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{bookingPage.title}</h1>
          {bookingPage.description && (
            <p className="text-gray-500 mt-1 text-sm">{bookingPage.description}</p>
          )}
        </div>

        <p className="text-gray-700 font-medium mb-4">ご都合の良い日時を選択してください</p>

        {/* 週ナビゲーション */}
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold text-gray-800">{monthLabel}</span>
          <div className="flex gap-2">
            <button
              onClick={prevWeek}
              disabled={weekDates[0] <= today}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> 前へ
            </button>
            <button
              onClick={nextWeek}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-gray-100"
            >
              次へ <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* カレンダーグリッド */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* ヘッダー行 */}
          <div className="grid border-b border-gray-200" style={{ gridTemplateColumns: '60px repeat(7, 1fr)' }}>
            <div className="p-2" />
            {weekDates.map((date, i) => {
              const isPast = date < today
              const isToday = toDateStr(date) === toDateStr(new Date())
              const hasSlots = (slotMap[toDateStr(date)] ?? []).length > 0
              return (
                <div key={i} className={cn(
                  'p-2 text-center border-l border-gray-100',
                  isPast && 'opacity-40'
                )}>
                  <div className={cn(
                    'text-xs font-medium',
                    i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-gray-500'
                  )}>
                    {DAY_LABELS[date.getDay()]}
                  </div>
                  <div className={cn(
                    'text-sm font-bold mt-0.5 w-7 h-7 mx-auto flex items-center justify-center rounded-full',
                    isToday && 'bg-teal-600 text-white',
                    !isToday && 'text-gray-800'
                  )}>
                    {date.getDate()}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 時間スロット行 */}
          {allTimes.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              この週に空き枠はありません
            </div>
          ) : (
            allTimes.map(timeStr => (
              <div key={timeStr} className="grid border-b border-gray-100 last:border-0" style={{ gridTemplateColumns: '60px repeat(7, 1fr)' }}>
                <div className="p-2 text-right pr-3 text-xs text-gray-400 pt-3">{timeStr}</div>
                {weekDates.map((date, i) => {
                  const isPast = date < today
                  const slot = getSlotForDateAndTime(date, timeStr)
                  return (
                    <div key={i} className="p-1 border-l border-gray-100">
                      {slot && !isPast ? (
                        <button
                          onClick={() => { setSelectedSlot(slot); setStep('fill-info') }}
                          className="w-full rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-xs font-medium py-2 px-1 transition-colors"
                        >
                          {timeStr}
                        </button>
                      ) : (
                        <div className="h-9" />
                      )}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function StepBar({ current }: { current: number }) {
  const steps = ['① 日程選択', '② 情報入力', '③ 日程調整完了']
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex">
          {steps.map((label, i) => (
            <div
              key={label}
              className={cn(
                'flex-1 py-3 text-center text-sm font-medium border-b-2 transition-colors',
                i + 1 === current
                  ? 'border-teal-500 text-teal-600'
                  : i + 1 < current
                  ? 'border-teal-200 text-teal-400'
                  : 'border-transparent text-gray-400'
              )}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
