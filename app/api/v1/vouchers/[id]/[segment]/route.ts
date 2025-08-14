import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest, canViewVideo } from '@/lib/auth'
import { nvrClient } from '@/lib/nvr'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; segment: string } }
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

    // Validate segment name (must be .ts file)
    if (!params.segment.endsWith('.ts') || params.segment.includes('..')) {
      return NextResponse.json(
        { error: 'Invalid segment name' },
        { status: 400 }
      )
    }

    // Get segment data
    const segmentData = await nvrClient.getSegment(params.id, params.segment)
    
    if (!segmentData) {
      return NextResponse.json(
        { error: 'Segment not found' },
        { status: 404 }
      )
    }

    return new NextResponse(segmentData, {
      headers: {
        'Content-Type': 'video/mp2t',
        'Cache-Control': 'public, max-age=3600',
        'Content-Length': segmentData.length.toString()
      }
    })
  } catch (error) {
    console.error(`Error serving segment ${params.segment} for voucher ${params.id}:`, error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}