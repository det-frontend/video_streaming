import { NextResponse } from 'next/server'
import { odooClient } from '@/lib/odoo'
import { nvrClient } from '@/lib/nvr'

export async function GET() {
  try {
    const [odooHealth, nvrHealth] = await Promise.all([
      odooClient.healthCheck().catch(() => false),
      nvrClient.healthCheck().catch(() => ({ ffmpegAvailable: false, tempDirWritable: false, mode: 'unknown' }))
    ])

    const health = {
      ok: true,
      timestamp: new Date().toISOString(),
      services: {
        odoo: {
          status: odooHealth ? 'healthy' : 'unhealthy'
        },
        nvr: {
          status: nvrHealth.ffmpegAvailable && nvrHealth.tempDirWritable ? 'healthy' : 'unhealthy',
          ffmpeg_available: nvrHealth.ffmpegAvailable,
          temp_dir_writable: nvrHealth.tempDirWritable,
          mode: nvrHealth.mode
        }
      },
      environment: {
        node_env: process.env.NODE_ENV,
        video_mode: process.env.VIDEO_MODE || 'ffmpeg'
      }
    }

    const status = odooHealth && nvrHealth.ffmpegAvailable && nvrHealth.tempDirWritable ? 200 : 503

    return NextResponse.json(health, { status })
  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json(
      {
        ok: false,
        error: 'Health check failed',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}