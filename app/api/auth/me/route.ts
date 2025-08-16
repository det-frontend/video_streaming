import { NextRequest, NextResponse } from "next/server";
import { sessionManager } from "@/lib/session-manager";

export async function GET(request: NextRequest) {
  const userSession = sessionManager.getUserSession(request);

  if (!userSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    id: userSession.id,
    email: userSession.email,
    name: userSession.name,
    role: userSession.role,
  });
}
