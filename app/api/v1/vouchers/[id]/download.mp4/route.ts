import { NextRequest, NextResponse } from "next/server";
import { sessionManager } from "@/lib/session-manager";
import { OdooClient } from "@/lib/odoo";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get user session
    const userSession = sessionManager.getUserSession(request);
    if (!userSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check video viewing permissions
    if (!sessionManager.canViewVideo(request)) {
      return NextResponse.json(
        { error: "Insufficient permissions to download video" },
        { status: 403 }
      );
    }

    // Initialize Odoo client with session
    const odooClient = new OdooClient();
    const odooSessionId = sessionManager.getOdooSessionId(request);

    if (odooSessionId) {
      console.log(
        "🔐 Using authenticated user's Odoo session for video download"
      );
      odooClient.setSessionId(odooSessionId);
    } else {
      console.log("❌ No Odoo session found - user must be authenticated");
      return NextResponse.json(
        { error: "Authentication required. Please log in first." },
        { status: 401 }
      );
    }

    // Fetch voucher details
    const voucher = await odooClient.getVoucher(params.id);

    // For now, return a placeholder response
    // In production, this would generate or serve an MP4 file
    return NextResponse.json(
      {
        message: "MP4 download not implemented yet",
        voucher_id: voucher.voucher_id,
        download_url: `/api/v1/vouchers/${params.id}/play.m3u8`,
      },
      { status: 501 }
    );
  } catch (error) {
    console.error(`Error downloading MP4 for voucher ${params.id}:`, error);

    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
