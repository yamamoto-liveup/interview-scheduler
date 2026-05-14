'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Mail, Phone, Plus, CheckCircle, Circle, Calendar, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  CANDIDATE_STATUS_LABELS, CANDIDATE_STATUS_COLORS,
  CANDIDATE_STATUS_ORDER, STAGE_LABELS, formatDateTime
} from '@/lib/utils'
import type { Candidate, Interview, Task, Profile, CandidateStatus, InterviewStage } from '@/types/database'

type Props = {
  candidate: Candidate
  interviews: (Interview & { profiles: { name: string } | null })[]
  tasks: (Task & { profiles: { name: string } | null })[]
  profiles: Profile[]
}

export function CandidateDetail({ candidate: initial, interviews, tasks: initialTasks, profiles }: Props) {
  const [candidate, setCandidate] = useState(initial)
  const [tasks, setTasks] = useState(initialTasks)
  const [showAddInterview, setShowAddInterview] = useState(false)
  const [showAddTask, setShowAddTask] = useState(false)
  const [notes, setNotes] = useState(candidate.notes ?? '')
  const [savingNotes, setSavingNotes] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function updateStatus(status: CandidateStatus) {
    await supabase.from('candidates').update({ status }).eq('id', candidate.id)
    setCandidate({ ...candidate, status })
    router.refresh()
  }

  async function saveNotes() {
    setSavingNotes(true)
    await supabase.from('candidates').update({ notes }).eq('id', candidate.id)
    setSavingNotes(false)
  }

  async function toggleTask(taskId: string, isDone: boolean) {
    await supabase.from('tasks').update({ is_done: !isDone }).eq('id', taskId)
    setTasks(tasks.map(t => t.id === taskId ? { ...t, is_done: !isDone } : t))
  }

  return (
    <div className="p-8 max-w-5xl">
      <Link href="/candidates" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        候補者一覧に戻る
      </Link>

      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xl">
            {candidate.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{candidate.name}</h1>
            {candidate.position && <p className="text-gray-500">{candidate.position}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Select value={candidate.status} onValueChange={(v) => updateStatus(v as CandidateStatus)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CANDIDATE_STATUS_ORDER.map(s => (
                <SelectItem key={s} value={s}>{CANDIDATE_STATUS_LABELS[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Status progress */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-1 overflow-x-auto">
            {CANDIDATE_STATUS_ORDER.filter(s => s !== 'rejected').map((s, i) => {
              const currentIdx = CANDIDATE_STATUS_ORDER.indexOf(candidate.status)
              const thisIdx = CANDIDATE_STATUS_ORDER.indexOf(s)
              const isActive = candidate.status === s
              const isPast = thisIdx < currentIdx && candidate.status !== 'rejected'
              return (
                <div key={s} className="flex items-center gap-1 flex-shrink-0">
                  <div className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                    isActive ? CANDIDATE_STATUS_COLORS[s] :
                    isPast ? 'bg-gray-100 text-gray-400 line-through' :
                    'bg-gray-50 text-gray-400'
                  }`}>
                    {CANDIDATE_STATUS_LABELS[s]}
                  </div>
                  {i < CANDIDATE_STATUS_ORDER.filter(s => s !== 'rejected').length - 1 && (
                    <div className="w-4 h-px bg-gray-200 flex-shrink-0" />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: info + notes */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-sm">連絡先</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <a href={`mailto:${candidate.email}`} className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                <Mail className="w-4 h-4" />
                {candidate.email}
              </a>
              {candidate.phone && (
                <a href={`tel:${candidate.phone}`} className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                  <Phone className="w-4 h-4" />
                  {candidate.phone}
                </a>
              )}
              {candidate.source && (
                <p className="text-sm text-gray-600">応募経路: {candidate.source}</p>
              )}
              <p className="text-xs text-gray-400">
                登録: {new Date(candidate.created_at).toLocaleDateString('ja-JP')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">メモ</CardTitle>
              <button onClick={saveNotes} className="text-xs text-blue-600 hover:underline">
                {savingNotes ? '保存中...' : '保存'}
              </button>
            </CardHeader>
            <CardContent>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={6}
                placeholder="メモを入力..."
                className="resize-none"
              />
            </CardContent>
          </Card>
        </div>

        {/* Right: interviews + tasks */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                面接履歴
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowAddInterview(true)} className="gap-1">
                <Plus className="w-3 h-3" />
                追加
              </Button>
            </CardHeader>
            <CardContent>
              {interviews.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">面接履歴がありません</p>
              ) : (
                <div className="space-y-3">
                  {interviews.map(interview => (
                    <div key={interview.id} className="p-3 rounded-lg border border-gray-100 bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge className="bg-blue-100 text-blue-700 text-xs">
                              {STAGE_LABELS[interview.stage]}
                            </Badge>
                            {interview.result && (
                              <Badge className={interview.result === 'pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                                {interview.result === 'pass' ? '通過' : '不合格'}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 mt-1">{formatDateTime(interview.start_at)}</p>
                          {interview.profiles && (
                            <p className="text-xs text-gray-500">面接官: {interview.profiles.name}</p>
                          )}
                          {interview.location && (
                            <p className="text-xs text-gray-500">場所: {interview.location}</p>
                          )}
                        </div>
                        <Badge className={
                          interview.status === 'scheduled' ? 'bg-blue-50 text-blue-600' :
                          interview.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                          'bg-red-50 text-red-600'
                        }>
                          {interview.status === 'scheduled' ? '予定' : interview.status === 'completed' ? '完了' : 'キャンセル'}
                        </Badge>
                      </div>
                      {interview.feedback && (
                        <p className="text-xs text-gray-600 mt-2 border-t border-gray-200 pt-2">{interview.feedback}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4" />
                タスク
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowAddTask(true)} className="gap-1">
                <Plus className="w-3 h-3" />
                追加
              </Button>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">タスクがありません</p>
              ) : (
                <div className="space-y-2">
                  {tasks.map(task => (
                    <div key={task.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50">
                      <button onClick={() => toggleTask(task.id, task.is_done)} className="mt-0.5 flex-shrink-0">
                        {task.is_done
                          ? <CheckCircle className="w-4 h-4 text-green-500" />
                          : <Circle className="w-4 h-4 text-gray-300" />
                        }
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${task.is_done ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {task.due_at && (
                            <span className={`text-xs ${new Date(task.due_at) < new Date() && !task.is_done ? 'text-red-500' : 'text-gray-400'}`}>
                              {new Date(task.due_at).toLocaleDateString('ja-JP')}
                            </span>
                          )}
                          {task.profiles && (
                            <span className="text-xs text-gray-400">担当: {task.profiles.name}</span>
                          )}
                        </div>
                      </div>
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                        task.priority === 'high' ? 'bg-red-500' :
                        task.priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-300'
                      }`} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {showAddInterview && (
        <AddInterviewDialog
          candidateId={candidate.id}
          profiles={profiles}
          onClose={() => { setShowAddInterview(false); router.refresh() }}
        />
      )}
      {showAddTask && (
        <AddTaskDialog
          candidateId={candidate.id}
          profiles={profiles}
          onClose={() => { setShowAddTask(false); router.refresh() }}
          onAdd={(task) => setTasks([task as any, ...tasks])}
        />
      )}
    </div>
  )
}

function AddInterviewDialog({ candidateId, profiles, onClose }: {
  candidateId: string; profiles: Profile[]; onClose: () => void
}) {
  const [form, setForm] = useState({
    stage: 'first' as InterviewStage,
    date: '', startTime: '10:00', endTime: '11:00',
    interviewer_id: '', location: '', feedback: '',
  })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const start_at = new Date(`${form.date}T${form.startTime}:00`).toISOString()
    const end_at = new Date(`${form.date}T${form.endTime}:00`).toISOString()
    await supabase.from('interviews').insert({
      candidate_id: candidateId,
      stage: form.stage,
      start_at, end_at,
      interviewer_id: form.interviewer_id || null,
      location: form.location || null,
      feedback: form.feedback || null,
    })
    onClose()
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>面接を追加</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>面接ステージ</Label>
              <Select value={form.stage} onValueChange={v => setForm({...form, stage: v as InterviewStage})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(['first', 'second', 'final'] as InterviewStage[]).map(s => (
                    <SelectItem key={s} value={s}>{STAGE_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>面接官</Label>
              <Select value={form.interviewer_id} onValueChange={v => setForm({...form, interviewer_id: v})}>
                <SelectTrigger><SelectValue placeholder="選択..." /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>日付</Label>
            <Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>開始時間</Label>
              <Input type="time" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} required />
            </div>
            <div className="space-y-2">
              <Label>終了時間</Label>
              <Input type="time" value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label>場所・URL</Label>
            <Input placeholder="Zoom URLや会議室名" value={form.location} onChange={e => setForm({...form, location: e.target.value})} />
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>キャンセル</Button>
            <Button type="submit" className="flex-1" disabled={loading}>{loading ? '追加中...' : '追加'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AddTaskDialog({ candidateId, profiles, onClose, onAdd }: {
  candidateId: string; profiles: Profile[]; onClose: () => void; onAdd: (task: Task) => void
}) {
  const [form, setForm] = useState({ title: '', description: '', assigned_to: '', due_at: '', priority: 'medium' })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('tasks').insert({
      title: form.title,
      description: form.description || null,
      candidate_id: candidateId,
      assigned_to: form.assigned_to || null,
      due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
      priority: form.priority as any,
      created_by: user?.id,
    }).select().single()
    if (data) onAdd(data)
    onClose()
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>タスクを追加</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>タイトル *</Label>
            <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>担当者</Label>
              <Select value={form.assigned_to} onValueChange={v => setForm({...form, assigned_to: v})}>
                <SelectTrigger><SelectValue placeholder="選択..." /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>優先度</Label>
              <Select value={form.priority} onValueChange={v => setForm({...form, priority: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">高</SelectItem>
                  <SelectItem value="medium">中</SelectItem>
                  <SelectItem value="low">低</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>期日</Label>
            <Input type="date" value={form.due_at} onChange={e => setForm({...form, due_at: e.target.value})} />
          </div>
          <div className="space-y-2">
            <Label>説明</Label>
            <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} />
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>キャンセル</Button>
            <Button type="submit" className="flex-1" disabled={loading}>{loading ? '追加中...' : '追加'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
