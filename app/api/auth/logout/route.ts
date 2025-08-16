import { NextRequest, NextResponse } from "next/server";
import { sessionManager } from "@/lib/session-manager";

export async function POST(request: NextRequest) {
  try {
    // Get user session
    const userSession = sessionManager.getUserSession(request);
    if (!userSession) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    console.log("🔐 Logout request for user:", userSession.name);

    // Destroy session
    try {
      await sessionManager.destroySession(request);
      console.log("✅ Session destroyed successfully");
    } catch (error) {
      console.log("⚠️  Could not destroy session:", error);
    }

    // Create response
    const response = NextResponse.json({
      message: "Logged out successfully",
      user: {
        id: userSession.id,
        email: userSession.email,
        name: userSession.name,
      },
    });

    // Clear authentication cookies
    response.cookies.set("auth-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0, // Expire immediately
    });

    response.cookies.set("odoo-session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0, // Expire immediately
    });

    console.log("✅ Logout successful for user:", userSession.name);
    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
