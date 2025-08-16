import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import { OdooUser, odooAuthService } from "./odoo-auth";

export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "viewer";
}

export interface JWTPayload extends User {
  iat: number;
  exp: number;
}

// For backward compatibility, we'll keep the old User interface
// but internally use OdooUser

export async function authenticateUser(
  email: string,
  password: string
): Promise<User | null> {
  // This function is now deprecated, use odooAuthService.authenticateUser instead
  const authResult = await odooAuthService.authenticateUser(email, password);

  if (authResult.success && authResult.user) {
    return {
      id: authResult.user.id,
      email: authResult.user.email,
      name: authResult.user.name,
      role: authResult.user.role,
    };
  }

  return null;
}

export function generateToken(user: User): string {
  return odooAuthService.generateToken(user as OdooUser);
}

export function verifyToken(token: string): JWTPayload | null {
  const odooUser = odooAuthService.verifyToken(token);
  if (!odooUser) return null;

  return {
    id: odooUser.id,
    email: odooUser.email,
    name: odooUser.name,
    role: odooUser.role,
    iat: 0, // JWT library will handle this
    exp: 0, // JWT library will handle this
  };
}

export function extractTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  // Also check cookies for browser requests
  const tokenCookie = request.cookies.get("auth-token");
  return tokenCookie?.value || null;
}

export function getUserFromRequest(request: NextRequest): JWTPayload | null {
  const token = extractTokenFromRequest(request);
  if (!token) return null;
  return verifyToken(token);
}

export function canViewVideo(role: string): boolean {
  return ["admin", "manager"].includes(role);
}

export function isAdmin(role: string): boolean {
  return role === "admin";
}

// New function to get Odoo session ID from request
export function getOdooSessionFromRequest(request: NextRequest): string | null {
  const sessionCookie = request.cookies.get("odoo-session");
  return sessionCookie?.value || null;
}

// New function to validate Odoo session
export async function validateOdooSession(sessionId: string): Promise<boolean> {
  return await odooAuthService.validateSession(sessionId);
}
