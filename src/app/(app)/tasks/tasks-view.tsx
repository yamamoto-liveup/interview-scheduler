'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Plus, CheckCircle, Circle, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import type { Task, Profile } from '@/types/database'

type EnrichedTask = Task & {
  candidates: { name: string } | null
  profiles: { name: string } | null
}

type Props = {
  tasks: EnrichedTask[]
  profiles: Profile[]
  candidates: { id: string; name: string }[]
  currentUserId: string
}

const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' }
const PRIORITY_COLORS = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
}

export function TasksView({ tasks: initialTasks, profiles, candidates, currentUserId }: Props) {
  const [tasks, setTasks] = useState(initialTasks)
  const [filter, setFilter] = useState<'all' | 'mine' | 'done'>('all')
  const [showAdd, setShowAdd] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const filtered = tasks.filter(t => {
    if (filter === 'mine') return t.assigned_to === currentUserId && !t.is_done
    if (filter === 'done') return t.is_done
    return !t.is_done
  })

  async function toggleTask(taskId: string, isDone: boolean) {
    await supabase.from('tasks').update({ is_done: !isDone }).eq('id', taskId)
    setTasks(tasks.map(t => t.id === taskId ? { ...t, is_done: !isDone } : t))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">タスク</h1>
          <p className="text-gray-500 mt-1">
            未完了: {tasks.filter(t => !t.is_done).length}件
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          タスクを追加
        </Button>
      </div>

      <div className="flex gap-2 mb-6">
        {(['all', 'mine', 'done'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f === 'all' ? '未完了すべて' : f === 'mine' ? '自分のタスク' : '完了済み'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-gray-500">
            {filter === 'done' ? '完了済みタスクはありません' : 'タスクはありません'}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(task => (
            <Card key={task.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleTask(task.id, task.is_done)} className="mt-0.5 flex-shrink-0">
                    {task.is_done
                      ? <CheckCircle className="w-5 h-5 text-green-500" />
                      : <Circle className="w-5 h-5 text-gray-300 hover:text-gray-400" />
                    }
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-sm font-medium ${task.is_done ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                        {task.title}
                      </p>
                      <Badge className={`text-xs ${PRIORITY_COLORS[task.priority]}`}>
                        {PRIORITY_LABELS[task.priority]}
                      </Badge>
                    </div>
                    {task.description && (
                      <p className="text-xs text-gray-500 mt-0.5 truncate">{task.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5">
                      {task.candidates && (
                        <Link
                          href={`/candidates/${task.candidate_id}`}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {task.candidates.name}
                        </Link>
                      )}
                      {task.profiles && (
                        <span className="text-xs text-gray-400">担当: {task.profiles.name}</span>
                      )}
                      {task.due_at && (
                        <span className={`text-xs ${
                          !task.is_done && new Date(task.due_at) < new Date()
                            ? 'text-red-500 font-medium'
                            : 'text-gray-400'
                        }`}>
                          期日: {new Date(task.due_at).toLocaleDateString('ja-JP')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showAdd && (
        <AddTaskDialog
          profiles={profiles}
          candidates={candidates}
          currentUserId={currentUserId}
          onClose={() => { setShowAdd(false); router.refresh() }}
          onAdd={(task) => setTasks([task as EnrichedTask, ...tasks])}
        />
      )}
    </div>
  )
}

function AddTaskDialog({ profiles, candidates, currentUserId, onClose, onAdd }: {
  profiles: Profile[]
  candidates: { id: string; name: string }[]
  currentUserId: string
  onClose: () => void
  onAdd: (task: Task) => void
}) {
  const [form, setForm] = useState({
    title: '', description: '', candidate_id: 'none', assigned_to: currentUserId,
    due_at: '', priority: 'medium',
  })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('tasks').insert({
      title: form.title,
      description: form.description || null,
      candidate_id: form.candidate_id !== 'none' ? form.candidate_id : null,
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
              <Label>候補者</Label>
              <Select value={form.candidate_id} onValueChange={v => setForm({...form, candidate_id: v})}>
                <SelectTrigger><SelectValue placeholder="選択..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">なし</SelectItem>
                  {candidates.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>担当者</Label>
              <Select value={form.assigned_to} onValueChange={v => setForm({...form, assigned_to: v})}>
                <SelectTrigger><SelectValue placeholder="選択..." /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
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
            <div className="space-y-2">
              <Label>期日</Label>
              <Input type="date" value={form.due_at} onChange={e => setForm({...form, due_at: e.target.value})} />
            </div>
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
