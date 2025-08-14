'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, Download, Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatDuration, calculateDuration } from '@/lib/utils'
import type { Voucher } from '@/lib/odoo'

interface VoucherTableProps {
  vouchers: Voucher[]
  userRole: string
}

export function VoucherTable({ vouchers, userRole }: VoucherTableProps) {
  const canViewVideo = ['admin', 'manager'].includes(userRole)

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Voucher ID</TableHead>
            <TableHead>Cashier</TableHead>
            <TableHead>Camera</TableHead>
            <TableHead>Open Time</TableHead>
            <TableHead>Close Time</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vouchers.map((voucher) => {
            const duration = calculateDuration(voucher.open_time, voucher.close_time)
            
            return (
              <TableRow key={voucher.voucher_id}>
                <TableCell className="font-medium">
                  {voucher.voucher_id}
                </TableCell>
                <TableCell>{voucher.cashier}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                    <Camera className="w-3 h-3" />
                    Camera {voucher.camera_id}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {formatDateTime(voucher.open_time)}
                </TableCell>
                <TableCell className="text-sm">
                  {formatDateTime(voucher.close_time)}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {formatDuration(duration)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {voucher.amount ? `$${voucher.amount.toFixed(2)}` : '-'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link href={`/voucher/${voucher.voucher_id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                    </Link>
                    {canViewVideo && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          window.open(`/api/v1/vouchers/${voucher.voucher_id}/download.mp4`, '_blank')
                        }}
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      
      {vouchers.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No vouchers found matching your criteria.
        </div>
      )}
    </div>
  )
}