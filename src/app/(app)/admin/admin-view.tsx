'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, Trash2, Shield, ShieldOff, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Profile } from '@/types/database'

type Props = {
  profiles: Profile[]
  currentUserId: string
}

export function AdminView({ profiles: initial, currentUserId }: Props) {
  const [profiles, setProfiles] = useState(initial)
  const [showInvite, setShowInvite] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()

  async function toggleAdmin(profileId: string, currentRole: string) {
    const newRole = currentRole === 'admin' ? 'member' : 'admin'
    const res = await fetch('/api/admin/update-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId, role: newRole }),
    })
    if (res.ok) {
      setProfiles(profiles.map(p => p.id === profileId ? { ...p, role: newRole as 'admin' | 'member' } : p))
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">メンバー管理</h1>
          <p className="text-gray-500 mt-1">チームメンバーの招待・権限管理</p>
        </div>
        <Button onClick={() => setShowInvite(true)} className="gap-2">
          <UserPlus className="w-4 h-4" />
          メンバーを招待
        </Button>
      </div>

      {message && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
          {message}
        </div>
      )}

      {/* 使い方ガイド */}
      <Card className="mb-6 border-blue-200 bg-blue-50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-blue-800">管理者向け操作ガイド</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-blue-700 space-y-1">
          <p>・「メンバーを招待」ボタンでメールアドレスを入力 → 招待メールが届く</p>
          <p>・招待された方はメールのリンクからパスワードを設定してログイン</p>
          <p>・「管理者」権限を付与すると、メンバー管理もできるようになる</p>
          <p>・「メンバー」権限は候補者管理・面接・タスクの操作が可能</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">メンバー一覧（{profiles.length}名）</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-gray-100">
            {profiles.map(profile => (
              <div key={profile.id} className="flex items-center gap-4 py-3">
                <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-semibold text-sm flex-shrink-0">
                  {profile.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 text-sm">{profile.name}</span>
                    {profile.id === currentUserId && (
                      <span className="text-xs text-gray-400">（あなた）</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{profile.email}</p>
                </div>
                <Badge className={profile.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}>
                  {profile.role === 'admin' ? '管理者' : 'メンバー'}
                </Badge>
                {profile.id !== currentUserId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleAdmin(profile.id, profile.role)}
                    className="gap-1 text-xs"
                    title={profile.role === 'admin' ? '管理者権限を外す' : '管理者権限を付与'}
                  >
                    {profile.role === 'admin'
                      ? <><ShieldOff className="w-3 h-3" /> 権限を外す</>
                      : <><Shield className="w-3 h-3" /> 管理者にする</>
                    }
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {showInvite && (
        <InviteDialog
          onClose={() => setShowInvite(false)}
          onSuccess={(msg) => { setMessage(msg); setShowInvite(false); router.refresh() }}
        />
      )}
    </div>
  )
}

function InviteDialog({ onClose, onSuccess }: { onClose: () => void; onSuccess: (msg: string) => void }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/admin/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name }),
    })
    const data = await res.json()
    if (res.ok) {
      onSuccess(`${email} に招待メールを送信しました`)
    } else {
      setError(data.error ?? '招待に失敗しました')
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            メンバーを招待
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleInvite} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>名前</Label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例: 田中 花子"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>メールアドレス</Label>
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="tanaka@company.com"
              required
            />
          </div>
          <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
            入力したメールアドレスに招待メールが届きます。受け取った方はリンクをクリックしてパスワードを設定するだけでログインできます。
          </p>
          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{error}</p>
          )}
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              キャンセル
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? '送信中...' : '招待メールを送る'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
