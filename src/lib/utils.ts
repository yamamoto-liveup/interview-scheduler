import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { CandidateStatus, InterviewStage } from '@/types/database'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const CANDIDATE_STATUS_LABELS: Record<CandidateStatus, string> = {
  screening: '書類選考',
  first_interview: '一次面接',
  second_interview: '二次面接',
  final_interview: '最終面接',
  offer: 'オファー中',
  hired: '採用',
  rejected: '不採用',
}

export const CANDIDATE_STATUS_COLORS: Record<CandidateStatus, string> = {
  screening: 'bg-gray-100 text-gray-700',
  first_interview: 'bg-blue-100 text-blue-700',
  second_interview: 'bg-indigo-100 text-indigo-700',
  final_interview: 'bg-purple-100 text-purple-700',
  offer: 'bg-yellow-100 text-yellow-700',
  hired: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

export const STAGE_LABELS: Record<InterviewStage, string> = {
  first: '一次面接',
  second: '二次面接',
  final: '最終面接',
}

export const CANDIDATE_STATUS_ORDER: CandidateStatus[] = [
  'screening',
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
  'hired',
  'rejected',
]

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })
}

export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
