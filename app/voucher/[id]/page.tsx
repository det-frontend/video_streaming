"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Clock,
  User,
  Copy,
  Download,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VideoPlayer } from "@/components/VideoPlayer";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTime, formatDuration, calculateDuration } from "@/lib/utils";
import type { Voucher } from "@/lib/odoo";

export default function VoucherDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [voucher, setVoucher] = useState<Voucher | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user && isAuthenticated) {
      fetchVoucher();
    }
  }, [user, isAuthenticated, params.id]);

  const fetchVoucher = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/v1/vouchers/${params.id}`, {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setVoucher(data);
        setError("");
      } else if (response.status === 404) {
        setError("Voucher not found");
      } else {
        setError("Failed to fetch voucher");
      }
    } catch (error) {
      setError("Network error");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const canViewVideo = user && ["admin", "manager"].includes(user.role);

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !voucher) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center mb-6">
            <Link href="/vouchers">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to Vouchers
              </Button>
            </Link>
          </div>

          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <div className="text-center">
                <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                <h2 className="text-lg font-medium text-gray-900 mb-2">
                  Error
                </h2>
                <p className="text-gray-600">{error}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const duration = calculateDuration(voucher.open_time, voucher.close_time);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Link href="/vouchers">
              <Button variant="outline" size="sm" className="mr-4">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to Vouchers
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">
              Voucher {voucher.voucher_id}
            </h1>
          </div>

          {canViewVideo && (
            <Button
              onClick={() => {
                window.open(
                  `/api/v1/vouchers/${voucher.voucher_id}/download.mp4`,
                  "_blank"
                );
              }}
            >
              <Download className="w-4 h-4 mr-1" />
              Download MP4
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Voucher Details */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Voucher Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Voucher ID
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-sm">
                      {voucher.voucher_id}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(voucher.voucher_id)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Cashier
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>{voucher.cashier}</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Camera
                  </label>
                  <div className="mt-1">
                    <Badge
                      variant="secondary"
                      className="flex items-center gap-1 w-fit"
                    >
                      <Camera className="w-3 h-3" />
                      Camera {voucher.camera_id}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Open Time
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="font-mono text-sm">
                      {formatDateTime(voucher.open_time)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(voucher.open_time)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Close Time
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="font-mono text-sm">
                      {formatDateTime(voucher.close_time)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(voucher.close_time)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Duration
                  </label>
                  <div className="mt-1">
                    <Badge variant="outline">{formatDuration(duration)}</Badge>
                  </div>
                </div>

                {voucher.amount && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">
                      Amount
                    </label>
                    <div className="mt-1">
                      <span className="text-lg font-semibold text-green-600">
                        ${voucher.amount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Video Player */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>CCTV Playback</CardTitle>
              </CardHeader>
              <CardContent>
                {canViewVideo ? (
                  <VideoPlayer
                    voucherId={voucher.voucher_id}
                    className="w-full"
                  />
                ) : (
                  <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
                    <div className="text-center">
                      <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                      <p className="text-lg font-medium text-gray-600">
                        Access Restricted
                      </p>
                      <p className="text-sm text-gray-500 mt-2">
                        You need manager or admin privileges to view CCTV
                        footage.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
