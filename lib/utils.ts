import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

export function calculateDuration(openTime: string, closeTime: string): number {
  const open = new Date(openTime).getTime()
  const close = new Date(closeTime).getTime()
  return Math.max(0, Math.floor((close - open) / 1000))
}

export function validateTimeWindow(openTime: string, closeTime: string): boolean {
  const open = new Date(openTime).getTime()
  const close = new Date(closeTime).getTime()
  return close > open
}