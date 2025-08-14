import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";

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

const JWT_SECRET = process.env.AUTH_SECRET || "fallback-secret";
const JWT_EXPIRES = (process.env.AUTH_JWT_EXPIRES || "1d") as string;

// Mock users for development
const MOCK_USERS: Array<User & { password: string }> = [
  {
    id: "1",
    email: "admin@example.com",
    name: "Admin User",
    role: "admin",
    password: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
  },
  {
    id: "2",
    email: "manager@example.com",
    name: "Manager User",
    role: "manager",
    password: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
  },
  {
    id: "3",
    email: "viewer@example.com",
    name: "Viewer User",
    role: "viewer",
    password: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
  },
];

export async function authenticateUser(
  email: string,
  password: string
): Promise<User | null> {
  const user = MOCK_USERS.find((u) => u.email === email);
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return null;

  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export function generateToken(user: User): string {
  return jwt.sign(user, JWT_SECRET as string, { expiresIn: JWT_EXPIRES });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET as string) as JWTPayload;
  } catch {
    return null;
  }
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
