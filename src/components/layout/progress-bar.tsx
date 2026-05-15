'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function ProgressBar() {
  const pathname = usePathname()
  const barRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    bar.style.width = '0%'
    bar.style.opacity = '1'
    bar.style.width = '100%'
    timerRef.current = setTimeout(() => {
      bar.style.opacity = '0'
    }, 300)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [pathname])

  return (
    <div
      ref={barRef}
      className="fixed top-0 left-0 z-[100] h-0.5 bg-blue-500 transition-all duration-300 ease-out"
      style={{ width: '0%', opacity: 0 }}
    />
  )
}
