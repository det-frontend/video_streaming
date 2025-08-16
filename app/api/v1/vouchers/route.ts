import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionManager } from "@/lib/session-manager";
import { OdooClient } from "@/lib/odoo";
import { rateLimiter } from "@/lib/rate-limiter";

const VoucherFiltersSchema = z.object({
  search: z
    .string()
    .nullable()
    .optional()
    .transform((val) => val || undefined),
  date_from: z
    .string()
    .nullable()
    .optional()
    .transform((val) => val || undefined),
  date_to: z
    .string()
    .nullable()
    .optional()
    .transform((val) => val || undefined),
  cashier: z
    .string()
    .nullable()
    .optional()
    .transform((val) => val || undefined),
  camera_id: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  config_ids: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val ? JSON.parse(val) : undefined)),
  session_ids: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val ? JSON.parse(val) : undefined)),
  page: z.string().transform((val) => parseInt(val) || 1),
  page_size: z.string().transform((val) => Math.min(parseInt(val) || 20, 100)),
});

export async function GET(request: NextRequest) {
  try {
    // Get user session
    const userSession = sessionManager.getUserSession(request);
    if (!userSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("🔐 Authenticated user:", userSession.name);

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const filters = VoucherFiltersSchema.parse({
      search: searchParams.get("search"),
      date_from: searchParams.get("date_from"),
      date_to: searchParams.get("date_to"),
      cashier: searchParams.get("cashier"),
      camera_id: searchParams.get("camera_id"),
      page: searchParams.get("page") || "1",
      page_size: searchParams.get("page_size") || "20",
      config_ids: searchParams.get("config_ids"),
      session_ids: searchParams.get("session_ids"),
    });

    // Transform date parameters for Odoo API
    const odooFilters = {
      ...filters,
      date_start: filters.date_from
        ? `${filters.date_from} 00:00:00`
        : undefined,
      date_stop: filters.date_to ? `${filters.date_to} 23:59:59` : undefined,
    };

    console.log("🔍 Fetching vouchers with filters:", odooFilters);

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

    // Fetch vouchers from Odoo with proper authentication
    const vouchersResponse = await odooClient.getVouchers(odooFilters);

    console.log(
      `✅ Returning ${vouchersResponse.items.length} vouchers (page ${vouchersResponse.page})`
    );
    return NextResponse.json(vouchersResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("❌ Validation error:", error.errors);
      return NextResponse.json(
        { error: "Invalid parameters", details: error.errors },
        { status: 400 }
      );
    }

    console.error("❌ Error fetching vouchers:", error);
    return NextResponse.json(
      { error: "Failed to fetch vouchers" },
      { status: 500 }
    );
  }
}
