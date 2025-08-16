import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionManager } from "@/lib/session-manager";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = LoginSchema.parse(body);

    console.log("🔐 Login attempt for:", email);

    // Authenticate user using session manager
    const loginResult = await sessionManager.authenticateUser(email, password);

    if (!loginResult.success || !loginResult.user) {
      console.log("❌ Login failed:", loginResult.error);
      return NextResponse.json(
        { error: loginResult.error || "Authentication failed" },
        { status: 401 }
      );
    }

    console.log("✅ Login successful for:", loginResult.user.name);

    // Create response with user data
    const response = NextResponse.json({
      success: true,
      user: {
        id: loginResult.user.id,
        email: loginResult.user.email,
        name: loginResult.user.name,
        role: loginResult.user.role,
      },
      token: loginResult.user.jwt_token,
    });

    // Set secure cookies
    response.cookies.set("auth-token", loginResult.user.jwt_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 1 day
    });

    response.cookies.set("odoo-session", loginResult.user.odoo_session_id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 1 day
    });

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }

    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
