import { NextResponse } from 'next/server'

export async function GET() {
  const config = {
    app_name: process.env.NEXT_PUBLIC_APP_NAME || 'Voucher CCTV',
    video_mode: process.env.VIDEO_MODE || 'ffmpeg',
    max_duration_seconds: parseInt(process.env.HLS_MAX_DURATION_SECONDS || '120'),
    segment_duration: parseInt(process.env.HLS_SEGMENT_DURATION || '2'),
    cleanup_ttl_minutes: parseInt(process.env.HLS_CLEANUP_TTL_MINUTES || '15'),
    rate_limit: {
      max_requests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10'),
      window_minutes: parseInt(process.env.RATE_LIMIT_WINDOW_MINUTES || '1')
    }
  }

  return NextResponse.json(config)
}