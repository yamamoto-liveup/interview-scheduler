'use client'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn, formatDateTime, STAGE_LABELS } from '@/lib/utils'
import { AddSlotDialog } from './add-slot-dialog'
import type { Interview, AvailabilitySlot, Profile } from '@/types/database'

type Props = {
  interviews: (Interview & { candidates: { name: string; position: string | null } | null; profiles: { name: string } | null })[]
  slots: (AvailabilitySlot & { profiles: { name: string } | null })[]
  profiles: Profile[]
  currentUserId: string
}

const DAYS = ['日', '月', '火', '水', '木', '金', '土']

export function CalendarView({ interviews, slots, profiles, currentUserId }: Props) {
  const today = new Date()
  const [current, setCurrent] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [showAddSlot, setShowAddSlot] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  const year = current.getFullYear()
  const month = current.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const days: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  function getInterviewsForDay(day: number) {
    return interviews.filter(i => {
      const d = new Date(i.start_at)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
    })
  }

  function getSlotsForDay(day: number) {
    return slots.filter(s => {
      const d = new Date(s.start_at)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day && !s.is_booked
    })
  }

  const selectedDayInterviews = selectedDate ? getInterviewsForDay(selectedDate.getDate()) : []
  const selectedDaySlots = selectedDate ? getSlotsForDay(selectedDate.getDate()) : []

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">カレンダー</h1>
          <p className="text-gray-500 mt-1">面接予定・空き枠管理</p>
        </div>
        <Button onClick={() => setShowAddSlot(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          空き枠を追加
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6">
              {/* Month Nav */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setCurrent(new Date(year, month - 1, 1))}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="font-semibold text-gray-900">
                  {year}年{month + 1}月
                </h2>
                <button
                  onClick={() => setCurrent(new Date(year, month + 1, 1))}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 mb-2">
                {DAYS.map(d => (
                  <div key={d} className={cn(
                    'text-center text-xs font-medium py-1',
                    d === '日' ? 'text-red-500' : d === '土' ? 'text-blue-500' : 'text-gray-500'
                  )}>
                    {d}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
                {days.map((day, i) => {
                  if (!day) return <div key={i} className="bg-gray-50 h-20" />
                  const dayInterviews = getInterviewsForDay(day)
                  const daySlots = getSlotsForDay(day)
                  const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year
                  const isSelected = selectedDate?.getDate() === day && selectedDate?.getMonth() === month
                  const dow = new Date(year, month, day).getDay()
                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDate(new Date(year, month, day))}
                      className={cn(
                        'bg-white h-20 p-1 text-left hover:bg-blue-50 transition-colors',
                        isSelected && 'ring-2 ring-inset ring-blue-500',
                      )}
                    >
                      <span className={cn(
                        'text-sm w-6 h-6 flex items-center justify-center rounded-full font-medium',
                        isToday && 'bg-blue-600 text-white',
                        !isToday && dow === 0 && 'text-red-500',
                        !isToday && dow === 6 && 'text-blue-500',
                        !isToday && dow !== 0 && dow !== 6 && 'text-gray-700',
                      )}>
                        {day}
                      </span>
                      <div className="mt-0.5 space-y-0.5">
                        {dayInterviews.slice(0, 2).map(i => (
                          <div key={i.id} className="text-[10px] bg-blue-100 text-blue-700 rounded px-1 truncate">
                            {i.candidates?.name}
                          </div>
                        ))}
                        {daySlots.length > 0 && (
                          <div className="text-[10px] bg-green-100 text-green-700 rounded px-1 truncate">
                            空き {daySlots.length}枠
                          </div>
                        )}
                        {dayInterviews.length > 2 && (
                          <div className="text-[10px] text-gray-500">+{dayInterviews.length - 2}</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Day detail */}
        <div>
          <Card className="h-full">
            <CardContent className="p-6">
              {selectedDate ? (
                <>
                  <h3 className="font-semibold text-gray-900 mb-4">
                    {selectedDate.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })}
                  </h3>
                  {selectedDayInterviews.length === 0 && selectedDaySlots.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">この日の予定はありません</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedDayInterviews.map(interview => (
                        <div key={interview.id} className="p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{interview.candidates?.name}</p>
                              <p className="text-xs text-gray-500">{interview.candidates?.position}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(interview.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                                {' - '}
                                {new Date(interview.end_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                              {interview.profiles && (
                                <p className="text-xs text-gray-500">面接官: {interview.profiles.name}</p>
                              )}
                            </div>
                            <Badge className="bg-blue-100 text-blue-700 text-xs flex-shrink-0">
                              {STAGE_LABELS[interview.stage]}
                            </Badge>
                          </div>
                        </div>
                      ))}
                      {selectedDaySlots.map(slot => (
                        <div key={slot.id} className="p-3 bg-green-50 rounded-lg">
                          <p className="text-sm font-medium text-gray-900">空き枠</p>
                          <p className="text-xs text-gray-500">{slot.profiles?.name}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(slot.start_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                            {' - '}
                            {new Date(slot.end_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">日付を選択すると詳細が表示されます</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {showAddSlot && (
        <AddSlotDialog
          profiles={profiles}
          currentUserId={currentUserId}
          onClose={() => setShowAddSlot(false)}
        />
      )}
    </div>
  )
}
