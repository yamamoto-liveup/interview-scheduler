'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Plus, Copy, ExternalLink, ToggleLeft, ToggleRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import type { BookingPage, Profile } from '@/types/database'

type Props = {
  bookingPages: (BookingPage & { profiles: { name: string } | null })[]
  profiles: Profile[]
  currentUserId: string
}

export function BookingSettings({ bookingPages: initial, profiles, currentUserId }: Props) {
  const [pages, setPages] = useState(initial)
  const [showAdd, setShowAdd] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''

  async function toggleActive(pageId: string, isActive: boolean) {
    await supabase.from('booking_pages').update({ is_active: !isActive }).eq('id', pageId)
    setPages(pages.map(p => p.id === pageId ? { ...p, is_active: !isActive } : p))
  }

  function copyLink(slug: string) {
    navigator.clipboard.writeText(`${baseUrl}/book/${slug}`)
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">予約ページ設定</h1>
          <p className="text-gray-500 mt-1">候補者が自分で日程選択できる予約ページを管理します</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          新規作成
        </Button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <p className="text-sm text-blue-800 font-medium">使い方</p>
        <ol className="text-sm text-blue-700 mt-2 space-y-1 list-decimal list-inside">
          <li>カレンダー画面で面接官の空き枠を登録する</li>
          <li>こちらで予約ページを作成し、候補者にURLを送る</li>
          <li>候補者が空き枠から日程を選ぶと、自動的に面接が登録される</li>
        </ol>
      </div>

      {pages.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-gray-500 mb-4">予約ページがありません</p>
            <Button onClick={() => setShowAdd(true)} variant="outline">作成する</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pages.map(page => (
            <Card key={page.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">{page.title}</CardTitle>
                    {page.description && (
                      <CardDescription className="mt-1">{page.description}</CardDescription>
                    )}
                  </div>
                  <button onClick={() => toggleActive(page.id, page.is_active)}>
                    {page.is_active
                      ? <ToggleRight className="w-8 h-8 text-blue-600" />
                      : <ToggleLeft className="w-8 h-8 text-gray-300" />
                    }
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                  <span>面接官: {page.profiles?.name}</span>
                  <span>{page.duration_minutes}分</span>
                  <Badge className={page.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}>
                    {page.is_active ? '公開中' : '非公開'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-3 py-2 text-gray-600 truncate">
                    {baseUrl}/book/{page.slug}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyLink(page.slug)}
                    className="gap-1 flex-shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    コピー
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="gap-1 flex-shrink-0"
                  >
                    <a href={`/book/${page.slug}`} target="_blank">
                      <ExternalLink className="w-3 h-3" />
                      開く
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showAdd && (
        <CreateBookingPageDialog
          profiles={profiles}
          currentUserId={currentUserId}
          onClose={() => { setShowAdd(false); router.refresh() }}
        />
      )}
    </div>
  )
}

function CreateBookingPageDialog({ profiles, currentUserId, onClose }: {
  profiles: Profile[]
  currentUserId: string
  onClose: () => void
}) {
  const [form, setForm] = useState({
    title: '面接日程のご確認',
    description: '',
    interviewer_id: currentUserId,
    duration_minutes: '60',
    slug: '',
  })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  function generateSlug(title: string) {
    return title.toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 30) + '-' + Math.random().toString(36).slice(2, 6)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const slug = form.slug || generateSlug(form.title)
    await supabase.from('booking_pages').insert({
      title: form.title,
      description: form.description || null,
      interviewer_id: form.interviewer_id,
      duration_minutes: parseInt(form.duration_minutes),
      slug,
    })
    onClose()
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>予約ページを作成</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>ページタイトル</Label>
            <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <div className="space-y-2">
            <Label>説明文（候補者に表示）</Label>
            <Textarea
              value={form.description}
              onChange={e => setForm({...form, description: e.target.value})}
              placeholder="例: 面接の日程を選択してください。..."
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>面接官</Label>
              <Select value={form.interviewer_id} onValueChange={v => setForm({...form, interviewer_id: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>面接時間</Label>
              <Select value={form.duration_minutes} onValueChange={v => setForm({...form, duration_minutes: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30分</SelectItem>
                  <SelectItem value="45">45分</SelectItem>
                  <SelectItem value="60">60分</SelectItem>
                  <SelectItem value="90">90分</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>URL スラッグ（任意）</Label>
            <Input
              value={form.slug}
              onChange={e => setForm({...form, slug: e.target.value})}
              placeholder="空欄で自動生成"
            />
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>キャンセル</Button>
            <Button type="submit" className="flex-1" disabled={loading}>{loading ? '作成中...' : '作成'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
