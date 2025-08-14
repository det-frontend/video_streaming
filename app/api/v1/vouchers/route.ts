import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUserFromRequest } from "@/lib/auth";
import { odooClient } from "@/lib/odoo";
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
  page: z.string().transform((val) => parseInt(val) || 1),
  page_size: z.string().transform((val) => Math.min(parseInt(val) || 20, 100)),
});

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const user = getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limiting
    const rateLimitKey = `vouchers:${user.id}`;
    const rateLimit = await rateLimiter.checkLimit(rateLimitKey);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": "10",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": new Date(rateLimit.resetTime).toISOString(),
          },
        }
      );
    }

    // Parse query parameters
    const url = new URL(request.url);
    const filters = VoucherFiltersSchema.parse({
      search: url.searchParams.get("search"),
      date_from: url.searchParams.get("date_from"),
      date_to: url.searchParams.get("date_to"),
      cashier: url.searchParams.get("cashier"),
      camera_id: url.searchParams.get("camera_id"),
      page: url.searchParams.get("page"),
      page_size: url.searchParams.get("page_size"),
    });

    // Fetch vouchers from Odoo
    const vouchers = await odooClient.getVouchers(filters);

    return NextResponse.json(vouchers, {
      headers: {
        "X-RateLimit-Limit": "10",
        "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        "X-RateLimit-Reset": new Date(rateLimit.resetTime).toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: error.errors },
        { status: 400 }
      );
    }

    console.error("Error fetching vouchers:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
