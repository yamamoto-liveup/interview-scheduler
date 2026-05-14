'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Plus, Search, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  CANDIDATE_STATUS_LABELS, CANDIDATE_STATUS_COLORS,
  CANDIDATE_STATUS_ORDER
} from '@/lib/utils'
import { AddCandidateDialog } from './add-candidate-dialog'
import type { Candidate, Profile, CandidateStatus } from '@/types/database'

type Props = {
  candidates: Candidate[]
  profiles: Profile[]
}

export function CandidatesList({ candidates, profiles }: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<CandidateStatus | 'all'>('all')
  const [showAdd, setShowAdd] = useState(false)

  const filtered = candidates.filter(c => {
    const matchSearch = c.name.includes(search) || c.email.includes(search) || (c.position ?? '').includes(search)
    const matchStatus = statusFilter === 'all' || c.status === statusFilter
    return matchSearch && matchStatus
  })

  const statusCounts = CANDIDATE_STATUS_ORDER.reduce((acc, s) => {
    acc[s] = candidates.filter(c => c.status === s).length
    return acc
  }, {} as Record<CandidateStatus, number>)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">候補者管理</h1>
          <p className="text-gray-500 mt-1">全{candidates.length}名</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          候補者を追加
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
            statusFilter === 'all'
              ? 'bg-gray-900 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          すべて ({candidates.length})
        </button>
        {CANDIDATE_STATUS_ORDER.map(s => (
          statusCounts[s] > 0 && (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                statusFilter === s
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {CANDIDATE_STATUS_LABELS[s]} ({statusCounts[s]})
            </button>
          )
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="名前・メール・ポジションで検索"
          className="pl-9"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Candidates */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-gray-500">
            候補者が見つかりません
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(candidate => (
            <Link key={candidate.id} href={`/candidates/${candidate.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-semibold flex-shrink-0">
                      {candidate.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{candidate.name}</span>
                        <Badge className={CANDIDATE_STATUS_COLORS[candidate.status as CandidateStatus]}>
                          {CANDIDATE_STATUS_LABELS[candidate.status as CandidateStatus]}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        {candidate.position && <span className="mr-3">{candidate.position}</span>}
                        <span>{candidate.email}</span>
                      </div>
                    </div>
                    <div className="text-sm text-gray-400 flex-shrink-0">
                      {new Date(candidate.created_at).toLocaleDateString('ja-JP')}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {showAdd && (
        <AddCandidateDialog profiles={profiles} onClose={() => setShowAdd(false)} />
      )}
    </div>
  )
}
