import { NextRequest, NextResponse } from "next/server";
import { sessionManager } from "@/lib/session-manager";
import { OdooClient } from "@/lib/odoo";
import { calculateDuration } from "@/lib/utils";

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

    console.log("🔐 Authenticated user:", userSession.name);

    // Initialize Odoo client
    const odooClient = new OdooClient();

    // Get Odoo session ID from user session
    const odooSessionId = sessionManager.getOdooSessionId(request);

    if (odooSessionId) {
      console.log("🔐 Using authenticated user's Odoo session");
      odooClient.setSessionId(odooSessionId);
    } else {
      console.log("❌ No Odoo session found - user must be authenticated");
      return NextResponse.json(
        { error: "Authentication required. Please log in first." },
        { status: 401 }
      );
    }

    // Fetch voucher from Odoo
    const voucher = await odooClient.getVoucher(params.id);

    // Add computed duration
    const duration = calculateDuration(voucher.open_time, voucher.close_time);

    return NextResponse.json({
      ...voucher,
      duration_seconds: duration,
    });
  } catch (error) {
    console.error(`Error fetching voucher ${params.id}:`, error);

    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
