import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import { odooAuthService } from "./odoo-auth";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "viewer";
  odoo_uid: number;
  odoo_session_id: string;
  database: string;
  jwt_token: string;
}

export interface LoginResponse {
  success: boolean;
  user?: UserSession;
  error?: string;
}

const JWT_SECRET = process.env.AUTH_SECRET || "fallback-secret";
const JWT_EXPIRES = process.env.AUTH_JWT_EXPIRES || "1d";

export class SessionManager {
  private static instance: SessionManager;

  private constructor() {}

  static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Authenticate user and create session
   */
  async authenticateUser(
    email: string,
    password: string
  ): Promise<LoginResponse> {
    try {
      console.log("🔐 Authenticating with Odoo server...");

      const authResult = await odooAuthService.authenticateUser(
        email,
        password
      );

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || "Authentication failed",
        };
      }

      // Create JWT token
      const jwtToken = jwt.sign(authResult.user, JWT_SECRET, {
        expiresIn: JWT_EXPIRES as string,
      });

      // Create user session
      const userSession: UserSession = {
        id: authResult.user.id,
        email: authResult.user.email,
        name: authResult.user.name,
        role: authResult.user.role,
        odoo_uid: authResult.user.odoo_uid,
        odoo_session_id: authResult.user.odoo_session_id,
        database: authResult.user.database,
        jwt_token: jwtToken,
      };

      console.log("✅ User session created:", userSession.name);

      return {
        success: true,
        user: userSession,
      };
    } catch (error: any) {
      console.error("❌ Authentication error:", error.message);
      return {
        success: false,
        error: "Authentication failed",
      };
    }
  }

  /**
   * Get user session from request
   */
  getUserSession(request: NextRequest): UserSession | null {
    try {
      // Try to get JWT token from Authorization header
      const authHeader = request.headers.get("authorization");
      let token = null;

      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        // Try to get from cookies
        const tokenCookie = request.cookies.get("auth-token");
        token = tokenCookie?.value || null;
      }

      if (!token) {
        return null;
      }

      // Verify JWT token
      const decoded = jwt.verify(token, JWT_SECRET) as UserSession;
      return decoded;
    } catch (error) {
      console.error("❌ Error getting user session:", error);
      return null;
    }
  }

  /**
   * Get Odoo session ID from user session
   */
  getOdooSessionId(request: NextRequest): string | null {
    const userSession = this.getUserSession(request);
    return userSession?.odoo_session_id || null;
  }

  /**
   * Validate user session
   */
  async validateSession(request: NextRequest): Promise<boolean> {
    const userSession = this.getUserSession(request);
    if (!userSession) {
      return false;
    }

    // Validate Odoo session
    try {
      const isValid = await odooAuthService.validateSession(
        userSession.odoo_session_id
      );
      return isValid;
    } catch (error) {
      console.error("❌ Session validation error:", error);
      return false;
    }
  }

  /**
   * Destroy user session
   */
  async destroySession(request: NextRequest): Promise<boolean> {
    const userSession = this.getUserSession(request);
    if (!userSession) {
      return false;
    }

    try {
      // Destroy Odoo session
      await odooAuthService.destroySession(userSession.odoo_session_id);
      console.log("✅ User session destroyed:", userSession.name);
      return true;
    } catch (error) {
      console.error("❌ Error destroying session:", error);
      return false;
    }
  }

  /**
   * Check if user can view videos
   */
  canViewVideo(request: NextRequest): boolean {
    const userSession = this.getUserSession(request);
    return ["admin", "manager"].includes(userSession?.role || "");
  }

  /**
   * Check if user is admin
   */
  isAdmin(request: NextRequest): boolean {
    const userSession = this.getUserSession(request);
    return userSession?.role === "admin";
  }

  /**
   * Get user role
   */
  getUserRole(request: NextRequest): string | null {
    const userSession = this.getUserSession(request);
    return userSession?.role || null;
  }
}

export const sessionManager = SessionManager.getInstance();
