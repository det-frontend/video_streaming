import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { odooClient } from '@/lib/odoo'
import { calculateDuration } from '@/lib/utils'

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

    // Fetch voucher from Odoo
    const voucher = await odooClient.getVoucher(params.id)
    
    // Add computed duration
    const duration = calculateDuration(voucher.open_time, voucher.close_time)
    
    return NextResponse.json({
      ...voucher,
      duration_seconds: duration
    })
  } catch (error) {
    console.error(`Error fetching voucher ${params.id}:`, error)
    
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