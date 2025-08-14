import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest, canViewVideo } from '@/lib/auth'
import { odooClient } from '@/lib/odoo'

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
        { error: 'Insufficient permissions to download video' },
        { status: 403 }
      )
    }

    // Fetch voucher details
    const voucher = await odooClient.getVoucher(params.id)
    
    // For now, return a placeholder response
    // In production, this would generate or serve an MP4 file
    return NextResponse.json(
      { 
        message: 'MP4 download not implemented yet',
        voucher_id: voucher.voucher_id,
        download_url: `/api/v1/vouchers/${params.id}/play.m3u8`
      },
      { status: 501 }
    )
  } catch (error) {
    console.error(`Error downloading MP4 for voucher ${params.id}:`, error)
    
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