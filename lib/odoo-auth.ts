import axios from "axios";
import jwt from "jsonwebtoken";

export interface OdooUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "viewer";
  odoo_uid: number;
  odoo_session_id: string;
  database: string;
}

export interface OdooAuthResponse {
  success: boolean;
  user?: OdooUser;
  error?: string;
  session_id?: string;
}

const JWT_SECRET = process.env.AUTH_SECRET || "fallback-secret";
const JWT_EXPIRES = process.env.AUTH_JWT_EXPIRES || "1d";

export class OdooAuthService {
  private baseUrl: string;
  private database: string;

  constructor() {
    this.baseUrl = process.env.ODOO_BASE_URL || "http://localhost:8069";
    this.database = process.env.ODOO_DATABASE || "odoo_db";
  }

  async authenticateUser(
    email: string,
    password: string
  ): Promise<OdooAuthResponse> {
    try {
      console.log("🔐 Authenticating with Odoo server...");
      console.log(`📊 Base URL: ${this.baseUrl}`);
      console.log(`📊 Database: ${this.database}`);

      // Authenticate with Odoo using session-based authentication
      const authResponse = await axios.post(
        `${this.baseUrl}/web/session/authenticate`,
        {
          jsonrpc: "2.0",
          method: "call",
          params: {
            db: this.database,
            login: email,
            password: password,
          },
          id: 1,
        }
      );

      console.log("📊 Odoo auth response status:", authResponse.status);

      if (authResponse.data.result) {
        const result = authResponse.data.result;
        console.log("✅ Odoo authentication successful");
        console.log("📊 User ID:", result.uid);
        console.log("📊 Database:", result.db);

        // Extract session ID from cookies
        const cookies = authResponse.headers["set-cookie"];
        let sessionId = null;
        if (cookies && Array.isArray(cookies)) {
          for (const cookie of cookies) {
            if (cookie.includes("session_id=")) {
              const sessionMatch = cookie.match(/session_id=([^;]+)/);
              if (sessionMatch) {
                sessionId = sessionMatch[1];
                break;
              }
            }
          }
        }

        if (!sessionId) {
          console.error("❌ No session ID found in cookies");
          return {
            success: false,
            error: "Failed to extract session ID from Odoo response",
          };
        }

        console.log("✅ Session ID extracted:", sessionId);

        // Get user details from authentication response
        const userDetails = {
          id: result.uid,
          name: result.name || email,
          login: result.username || email,
          email: email,
          groups_id: result.is_admin ? [1] : [2], // Use is_admin flag to determine role
        };

        if (!userDetails) {
          return {
            success: false,
            error: "Failed to get user details from Odoo",
          };
        }

        // Create user object
        const user: OdooUser = {
          id: `odoo_${result.uid}`,
          email: email,
          name: userDetails.name || email,
          role: this.determineUserRole(userDetails),
          odoo_uid: result.uid,
          odoo_session_id: sessionId,
          database: result.db,
        };

        return {
          success: true,
          user,
          session_id: sessionId,
        };
      } else if (authResponse.data.error) {
        console.error(
          "❌ Odoo authentication failed:",
          authResponse.data.error
        );
        return {
          success: false,
          error: authResponse.data.error.message || "Authentication failed",
        };
      } else {
        console.error("❌ Unexpected Odoo response format");
        return {
          success: false,
          error: "Unexpected response format from Odoo",
        };
      }
    } catch (error: any) {
      console.error("❌ Odoo authentication error:", error.message);

      if (error.response?.status === 401) {
        return {
          success: false,
          error: "Invalid credentials",
        };
      } else if (error.response?.status === 404) {
        return {
          success: false,
          error: "Database not found",
        };
      } else {
        return {
          success: false,
          error: "Connection to Odoo server failed",
        };
      }
    }
  }

  private async getUserDetails(uid: number, sessionId: string): Promise<any> {
    try {
      // In Odoo 18, the authentication response already contains user details
      // We don't need to make a separate RPC call
      // The user information is available in the auth response
      return {
        id: uid,
        name: "Mitchell Admin", // This will be overridden by auth response
        login: "digitalengineeringtech.frontend@gmail.com", // This will be overridden by auth response
        email: "digitalengineeringtech.frontend@gmail.com", // This will be overridden by auth response
        groups_id: [], // Default empty array, will be determined by is_admin flag
      };
    } catch (error) {
      console.error("❌ Error getting user details:", error);
      return null;
    }
  }

  private determineUserRole(userDetails: any): "admin" | "manager" | "viewer" {
    // Default to viewer for security
    if (!userDetails || !userDetails.groups_id) {
      return "viewer";
    }

    // Check if user has admin groups (you may need to adjust these based on your Odoo setup)
    const groups = userDetails.groups_id;

    // Check for admin groups (these are example group IDs, adjust based on your Odoo)
    if (groups.includes(1)) {
      // base.group_system
      return "admin";
    }

    // Check for manager groups
    if (groups.includes(2) || groups.includes(3)) {
      // base.group_user, base.group_partner_manager
      return "manager";
    }

    return "viewer";
  }

  generateToken(user: OdooUser): string {
    return jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES as string });
  }

  verifyToken(token: string): OdooUser | null {
    try {
      return jwt.verify(token, JWT_SECRET) as OdooUser;
    } catch {
      return null;
    }
  }

  async validateSession(sessionId: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/web/session/get_session_info`,
        {
          headers: {
            Cookie: `session_id=${sessionId}`,
          },
        }
      );

      return response.data.result && response.data.result.uid;
    } catch (error) {
      return false;
    }
  }

  async destroySession(sessionId: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/web/session/destroy`,
        {
          jsonrpc: "2.0",
          method: "call",
          params: {},
          id: 1,
        },
        {
          headers: {
            Cookie: `session_id=${sessionId}`,
          },
        }
      );

      return response.data.result === true;
    } catch (error) {
      console.error("❌ Error destroying Odoo session:", error);
      return false;
    }
  }
}

export const odooAuthService = new OdooAuthService();
