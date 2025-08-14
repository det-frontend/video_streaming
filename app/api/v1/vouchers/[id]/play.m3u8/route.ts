import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest, canViewVideo } from '@/lib/auth'
import { odooClient } from '@/lib/odoo'
import { nvrClient } from '@/lib/nvr'
import { rateLimiter } from '@/lib/rate-limiter'
import { validateTimeWindow } from '@/lib/utils'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check video viewing permissions
    if (!canViewVideo(user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions to view video' },
        { status: 403 }
      )
    }

    // Rate limiting per user + voucher
    const rateLimitKey = `playback:${user.id}:${params.id}`
    const rateLimit = await rateLimiter.checkLimit(rateLimitKey)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    // Fetch voucher details
    const voucher = await odooClient.getVoucher(params.id)
    
    // Validate time window
    if (!validateTimeWindow(voucher.open_time, voucher.close_time)) {
      return NextResponse.json(
        { error: 'Invalid time window: close time must be after open time' },
        { status: 400 }
      )
    }

    // Check if playlist already exists
    let playlist = await nvrClient.getPlaylist(params.id)
    
    if (!playlist) {
      // Generate new playback
      try {
        await nvrClient.generatePlayback({
          voucherId: params.id,
          cameraId: voucher.camera_id,
          startTime: voucher.open_time,
          endTime: voucher.close_time,
          prebufferSeconds: 3,
          postbufferSeconds: 3
        })
        
        // Wait a moment for generation to start
        await new Promise(resolve => setTimeout(resolve, 1000))
        playlist = await nvrClient.getPlaylist(params.id)
      } catch (error) {
        console.error(`Error generating playback for voucher ${params.id}:`, error)
        return NextResponse.json(
          { error: 'Failed to generate video playback' },
          { status: 500 }
        )
      }
    }

    if (!playlist) {
      return NextResponse.json(
        { error: 'Playlist not ready, please try again' },
        { status: 202 }
      )
    }

    // Log audit trail
    console.log(`User ${user.email} (${user.role}) played voucher ${params.id} from ${request.ip || 'unknown IP'}`)

    return new NextResponse(playlist, {
      headers: {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })
  } catch (error) {
    console.error(`Error serving playlist for voucher ${params.id}:`, error)
    
    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json(
        { error: 'Voucher not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}