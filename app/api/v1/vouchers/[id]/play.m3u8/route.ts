import { NextRequest, NextResponse } from "next/server";
import { sessionManager } from "@/lib/session-manager";
import { OdooClient } from "@/lib/odoo";
import { nvrClient } from "@/lib/nvr";
import { rateLimiter } from "@/lib/rate-limiter";
import { validateTimeWindow } from "@/lib/utils";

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
        { error: "Insufficient permissions to view video" },
        { status: 403 }
      );
    }

    // Rate limiting per user + voucher
    const rateLimitKey = `playback:${userSession.id}:${params.id}`;
    const rateLimit = await rateLimiter.checkLimit(rateLimitKey);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429 }
      );
    }

    // Initialize Odoo client with session
    const odooClient = new OdooClient();
    const odooSessionId = sessionManager.getOdooSessionId(request);

    if (odooSessionId) {
      console.log(
        "🔐 Using authenticated user's Odoo session for video playback"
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

    // Validate time window
    if (!validateTimeWindow(voucher.open_time, voucher.close_time)) {
      return NextResponse.json(
        { error: "Invalid time window: close time must be after open time" },
        { status: 400 }
      );
    }

    // Check if playlist already exists
    let playlist = await nvrClient.getPlaylist(params.id);

    if (!playlist) {
      // Generate new playback
      try {
        await nvrClient.generatePlayback({
          voucherId: params.id,
          cameraId: voucher.camera_id,
          startTime: voucher.open_time,
          endTime: voucher.close_time,
          prebufferSeconds: 3,
          postbufferSeconds: 3,
        });

        // Wait a moment for generation to start
        await new Promise((resolve) => setTimeout(resolve, 1000));
        playlist = await nvrClient.getPlaylist(params.id);
      } catch (error) {
        console.error(
          `Error generating playback for voucher ${params.id}:`,
          error
        );
        return NextResponse.json(
          { error: "Failed to generate video playback" },
          { status: 500 }
        );
      }
    }

    if (!playlist) {
      return NextResponse.json(
        { error: "Playlist not ready, please try again" },
        { status: 202 }
      );
    }

    // Log audit trail
    console.log(
      `User ${userSession.email} (${userSession.role}) played voucher ${params.id} from ${request.ip || "unknown IP"}`
    );

    return new NextResponse(playlist, {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    console.error(`Error serving playlist for voucher ${params.id}:`, error);

    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
