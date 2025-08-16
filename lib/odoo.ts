import axios, { AxiosInstance } from "axios";
import { z } from "zod";

// Updated Zod schemas to match Odoo POS API structure
const VoucherSchema = z.object({
  voucher_id: z.string(),
  transaction_id: z.string().optional(),
  amount: z.number(),
  currency: z.string().optional(),
  timestamp: z.string().optional(),
  status: z.string().optional(),
  cashier: z.string().optional(),
  camera_id: z.number().optional(),
  open_time: z.string().optional(),
  close_time: z.string().optional(),
  // Additional fields from Odoo POS API
  pos_session_id: z.number().nullable().optional(),
  config_id: z.number().nullable().optional(),
  order_id: z.string().optional(),
  payment_method: z.string().optional(),
  tax_amount: z.number().optional(),
  discount_amount: z.number().optional(),
  // Product details from API documentation
  product_name: z.string().optional(),
  product_id: z.number().optional(),
  barcode: z.string().optional(),
  quantity: z.number().optional(),
  price_unit: z.number().optional(),
  uom: z.string().optional(),
  base_amount: z.number().optional(),
});

export const VouchersResponseSchema = z.object({
  items: z.array(VoucherSchema),
  page: z.number(),
  page_size: z.number(),
  total: z.number(),
});

export type Voucher = z.infer<typeof VoucherSchema>;
export type VouchersResponse = z.infer<typeof VouchersResponseSchema>;

export interface VoucherFilters {
  search?: string;
  date_from?: string;
  date_to?: string;
  date_start?: string; // Odoo API parameter
  date_stop?: string; // Odoo API parameter
  cashier?: string;
  camera_id?: number;
  page?: number;
  page_size?: number;
  config_ids?: number[];
  session_ids?: number[];
}

interface OdooAuthResponse {
  uid: number;
  user_context: {
    lang: string;
    tz: string;
  };
  db: string;
  session_id: string;
}

export class OdooClient {
  private client: AxiosInstance;
  private sessionId: string | null = null;
  private baseUrl: string;
  private database: string;

  constructor() {
    this.baseUrl = process.env.ODOO_BASE_URL || "http://localhost:8069";
    this.database = process.env.ODOO_DATABASE || "odoo_db";

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  // Set session ID from authenticated user
  setSessionId(sessionId: string) {
    this.sessionId = sessionId;
    this.client.defaults.headers.common["Cookie"] = `session_id=${sessionId}`;
    console.log("✅ Odoo session ID set:", sessionId);
  }

  private async ensureAuthenticated(): Promise<void> {
    if (!this.sessionId) {
      throw new Error(
        "No Odoo session ID provided. User must be authenticated first."
      );
    }
  }

  async getVouchers(filters: VoucherFilters = {}): Promise<VouchersResponse> {
    try {
      await this.ensureAuthenticated();

      console.log("🔍 Fetching vouchers using Odoo RPC API...");

      // Use Odoo's standard RPC API to fetch POS orders
      const domain = [];

      // Add date filters if provided
      if (filters.date_start || filters.date_from) {
        const startDate = filters.date_start || filters.date_from;
        domain.push(["date_order", ">=", startDate]);
      }

      if (filters.date_stop || filters.date_to) {
        const endDate = filters.date_stop || filters.date_to;
        domain.push(["date_order", "<=", endDate]);
      }

      // Add config filters if provided
      if (filters.config_ids && filters.config_ids.length > 0) {
        domain.push(["config_id", "in", filters.config_ids]);
      }

      // Add session filters if provided
      if (filters.session_ids && filters.session_ids.length > 0) {
        domain.push(["session_id", "in", filters.session_ids]);
      }

      console.log("📊 Search domain:", domain);

      // Fetch POS orders using RPC
      const rpcResponse = await this.client.post(
        "/web/dataset/call_kw/pos.order/search_read",
        {
          jsonrpc: "2.0",
          method: "call",
          params: {
            model: "pos.order",
            method: "search_read",
            args: [],
            kwargs: {
              domain: domain,
              fields: [
                "id",
                "name",
                "date_order",
                "amount_total",
                "amount_tax",
                "partner_id",
                "config_id",
                "session_id",
                "state",
              ],
              limit: 1000, // Get more orders for better pagination
            },
          },
          id: 1,
        }
      );

      console.log("📊 RPC response status:", rpcResponse.status);

      if (rpcResponse.data.result) {
        const posOrders = rpcResponse.data.result;
        console.log(`📊 Found ${posOrders.length} POS orders`);

        // Convert POS orders to vouchers
        const vouchers: Voucher[] = posOrders.map(
          (order: any, index: number) => {
            return {
              voucher_id: `VCH${String(order.id).padStart(6, "0")}`,
              transaction_id:
                order.name || `TXN${String(order.id).padStart(6, "0")}`,
              amount: order.amount_total || 0,
              currency: "$", // Default currency
              timestamp: order.date_order || new Date().toISOString(),
              status:
                order.state === "paid" || order.state === "done"
                  ? "completed"
                  : "pending",
              cashier: "POS System", // Default value
              camera_id: (order.id % 4) + 1, // Simple mapping
              open_time: order.date_order || new Date().toISOString(),
              close_time: order.date_order || new Date().toISOString(),
              pos_session_id: order.session_id?.[0] || null,
              config_id: order.config_id?.[0] || null,
              order_id: order.id,
              payment_method: "POS",
              tax_amount: order.amount_tax || 0,
              discount_amount: 0, // Not available in this Odoo version
              product_name: `Order ${order.name}`,
              product_id: order.id,
              barcode: `BAR${String(order.id).padStart(6, "0")}`,
              quantity: 1,
              price_unit: order.amount_total || 0,
              uom: "Units",
              base_amount: order.amount_total || 0,
            };
          }
        );

        // Apply pagination
        const page = filters.page || 1;
        const pageSize = filters.page_size || 20;
        const startIndex = (page - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        const paginatedVouchers = vouchers.slice(startIndex, endIndex);

        console.log(
          `📊 Converted ${vouchers.length} POS orders to vouchers, returning ${paginatedVouchers.length} for page ${page}`
        );

        return {
          items: paginatedVouchers,
          page,
          page_size: pageSize,
          total: vouchers.length,
        };
      } else {
        console.log("❌ No result in RPC response");
        return {
          items: [],
          page: filters.page || 1,
          page_size: filters.page_size || 20,
          total: 0,
        };
      }
    } catch (error) {
      console.error("❌ Error fetching vouchers from Odoo:", error);
      throw new Error("Failed to fetch vouchers from Odoo");
    }
  }

  async getVoucher(voucherId: string): Promise<Voucher> {
    try {
      await this.ensureAuthenticated();

      console.log(`🔍 Fetching single voucher: ${voucherId}`);

      // Extract the order ID from the voucher ID
      const orderIdMatch = voucherId.match(/VCH(\d+)/);
      if (!orderIdMatch) {
        throw new Error(`Invalid voucher ID format: ${voucherId}`);
      }

      const orderId = parseInt(orderIdMatch[1]);

      // Fetch the specific POS order using RPC
      const rpcResponse = await this.client.post(
        "/web/dataset/call_kw/pos.order/search_read",
        {
          jsonrpc: "2.0",
          method: "call",
          params: {
            model: "pos.order",
            method: "search_read",
            args: [],
            kwargs: {
              domain: [["id", "=", orderId]],
              fields: [
                "id",
                "name",
                "date_order",
                "amount_total",
                "amount_tax",
                "partner_id",
                "config_id",
                "session_id",
                "state",
              ],
              limit: 1,
            },
          },
          id: 1,
        }
      );

      if (rpcResponse.data.result && rpcResponse.data.result.length > 0) {
        const order = rpcResponse.data.result[0];

        const voucher: Voucher = {
          voucher_id: `VCH${String(order.id).padStart(6, "0")}`,
          transaction_id:
            order.name || `TXN${String(order.id).padStart(6, "0")}`,
          amount: order.amount_total || 0,
          currency: "$",
          timestamp: order.date_order || new Date().toISOString(),
          status:
            order.state === "paid" || order.state === "done"
              ? "completed"
              : "pending",
          cashier: "POS System",
          camera_id: (order.id % 4) + 1,
          open_time: order.date_order || new Date().toISOString(),
          close_time: order.date_order || new Date().toISOString(),
          pos_session_id: order.session_id?.[0] || null,
          config_id: order.config_id?.[0] || null,
          order_id: order.id,
          payment_method: "POS",
          tax_amount: order.amount_tax || 0,
          discount_amount: 0, // Not available in this Odoo version
          product_name: `Order ${order.name}`,
          product_id: order.id,
          barcode: `BAR${String(order.id).padStart(6, "0")}`,
          quantity: 1,
          price_unit: order.amount_total || 0,
          uom: "Units",
          base_amount: order.amount_total || 0,
        };

        console.log(`✅ Found voucher: ${voucher.voucher_id}`);
        return voucher;
      }

      throw new Error(`Voucher ${voucherId} not found`);
    } catch (error) {
      console.error(`Error fetching voucher ${voucherId} from Odoo:`, error);
      throw new Error(`Failed to fetch voucher ${voucherId} from Odoo`);
    }
  }

  private transformPOSDataToVouchers(
    posData: any,
    filters: VoucherFilters = {}
  ): Voucher[] {
    console.log("🔄 Transforming POS data to vouchers...");
    console.log("📊 POS data structure:", Object.keys(posData || {}));

    const vouchers: Voucher[] = [];
    let voucherIndex = 1;

    // Handle the structure from api.md documentation
    if (posData.products && Array.isArray(posData.products)) {
      console.log(
        `📊 Processing ${posData.products.length} product categories`
      );

      posData.products.forEach((category: any) => {
        if (category.products && Array.isArray(category.products)) {
          category.products.forEach((product: any) => {
            const voucher: Voucher = {
              voucher_id: `VCH${String(voucherIndex).padStart(6, "0")}`,
              transaction_id: `TXN${String(voucherIndex).padStart(6, "0")}`,
              amount:
                product.total_paid ||
                product.price_unit * product.quantity ||
                0,
              currency: posData.currency?.symbol || "$",
              timestamp: new Date().toISOString(),
              status: "completed",
              cashier: "POS System",
              camera_id: this.determineCameraId(voucherIndex, product),
              open_time: new Date().toISOString(),
              close_time: new Date().toISOString(),
              pos_session_id: null,
              config_id: null,
              order_id: String(product.product_id || voucherIndex),
              payment_method: "POS",
              tax_amount: 0, // Calculate from tax data if available
              discount_amount: product.discount || 0,
              product_name: product.product_name || `Product ${voucherIndex}`,
              product_id: product.product_id || voucherIndex,
              barcode:
                product.barcode ||
                `BAR${String(voucherIndex).padStart(6, "0")}`,
              quantity: product.quantity || 1,
              price_unit: product.price_unit || 0,
              uom: product.uom || "Units",
              base_amount: product.base_amount || product.total_paid || 0,
            };

            vouchers.push(voucher);
            voucherIndex++;
          });
        }
      });
    }

    // If no products structure, try to create vouchers from basic order data
    if (vouchers.length === 0 && posData.nbr_orders) {
      console.log(
        `📊 Creating ${posData.nbr_orders} vouchers from order count`
      );

      for (let i = 0; i < posData.nbr_orders; i++) {
        const voucher: Voucher = {
          voucher_id: `VCH${String(i + 1).padStart(6, "0")}`,
          transaction_id: `TXN${String(i + 1).padStart(6, "0")}`,
          amount: posData.total_paid / posData.nbr_orders || 0,
          currency: posData.currency?.symbol || "$",
          timestamp: new Date().toISOString(),
          status: "completed",
          cashier: "POS System",
          camera_id: this.determineCameraId(i + 1, {}), // Pass an empty object for category
          open_time: new Date().toISOString(),
          close_time: new Date().toISOString(),
          pos_session_id: null,
          config_id: null,
          order_id: String(i + 1),
          payment_method: "POS",
          tax_amount: posData.taxes?.[0]?.tax_amount || 0,
          discount_amount: posData.discount_amount || 0,
          product_name: `Order ${i + 1}`,
          product_id: i + 1,
          barcode: `BAR${String(i + 1).padStart(6, "0")}`,
          quantity: 1,
          price_unit: posData.total_paid / posData.nbr_orders || 0,
          uom: "Units",
          base_amount: posData.total_paid / posData.nbr_orders || 0,
        };

        vouchers.push(voucher);
      }
    }

    // Apply filters if provided
    if (filters.search || filters.cashier || filters.camera_id) {
      return this.applyFilters(vouchers, filters);
    }

    console.log(`✅ Transformed ${vouchers.length} vouchers from POS data`);
    return vouchers;
  }

  private determineCameraId(product: any, category: any): number {
    // Logic to determine camera ID based on product or POS configuration
    // This would need to be customized based on your specific setup
    // For now, a simple example based on product ID or category name
    if (product.product_id) {
      return (product.product_id % 4) + 1; // Simple example mapping
    } else if (category.name) {
      return (category.name.charCodeAt(0) % 4) + 1; // Example based on category name
    }
    return 1; // Default camera
  }

  private applyFilters(
    vouchers: Voucher[],
    filters: VoucherFilters
  ): Voucher[] {
    let filtered = [...vouchers];

    if (filters.search) {
      filtered = filtered.filter((v) =>
        v.voucher_id.toLowerCase().includes(filters.search!.toLowerCase())
      );
    }

    if (filters.cashier) {
      filtered = filtered.filter(
        (v) =>
          v.cashier &&
          v.cashier.toLowerCase().includes(filters.cashier!.toLowerCase())
      );
    }

    if (filters.camera_id) {
      filtered = filtered.filter((v) => v.camera_id === filters.camera_id);
    }

    return filtered;
  }

  async getDailySummary(date?: string): Promise<any> {
    try {
      await this.ensureAuthenticated();

      const dateParam = date || new Date().toISOString().split("T")[0];
      console.log(`🔍 Fetching daily summary for: ${dateParam}`);

      // Use RPC to get POS orders for the specific date
      const startDate = `${dateParam} 00:00:00`;
      const endDate = `${dateParam} 23:59:59`;

      const rpcResponse = await this.client.post(
        "/web/dataset/call_kw/pos.order/search_read",
        {
          jsonrpc: "2.0",
          method: "call",
          params: {
            model: "pos.order",
            method: "search_read",
            args: [],
            kwargs: {
              domain: [
                ["date_order", ">=", startDate],
                ["date_order", "<=", endDate],
                ["state", "in", ["paid", "done"]],
              ],
              fields: [
                "id",
                "name",
                "date_order",
                "amount_total",
                "amount_tax",
                "partner_id",
                "config_id",
                "session_id",
              ],
            },
          },
          id: 1,
        }
      );

      if (rpcResponse.data.result) {
        const orders = rpcResponse.data.result;
        console.log(`📊 Found ${orders.length} orders for ${dateParam}`);

        // Calculate summary
        const totalSales = orders.reduce(
          (sum: number, order: any) => sum + (order.amount_total || 0),
          0
        );
        const totalTax = orders.reduce(
          (sum: number, order: any) => sum + (order.amount_tax || 0),
          0
        );
        const totalDiscount = 0; // Not available in this Odoo version
        const averageOrderValue =
          orders.length > 0 ? totalSales / orders.length : 0;

        return {
          date: dateParam,
          total_sales: totalSales,
          total_orders: orders.length,
          average_order_value: averageOrderValue,
          total_products_sold: orders.length, // Simplified
          payment_breakdown: {
            pos: totalSales,
          },
          top_selling_products: [], // Would need additional RPC calls
          tax_summary: {
            total_tax: totalTax,
            tax_rate: totalSales > 0 ? (totalTax / totalSales) * 100 : 0,
          },
          discount_summary: {
            total_discounts: totalDiscount,
            discount_rate:
              totalSales > 0 ? (totalDiscount / totalSales) * 100 : 0,
          },
        };
      } else {
        console.log("❌ No result in RPC response");
        return {
          date: dateParam,
          total_sales: 0,
          total_orders: 0,
          average_order_value: 0,
          total_products_sold: 0,
          payment_breakdown: {},
          top_selling_products: [],
          tax_summary: { total_tax: 0, tax_rate: 0 },
          discount_summary: { total_discounts: 0, discount_rate: 0 },
        };
      }
    } catch (error) {
      console.error("❌ Error fetching daily summary via RPC:", error);
      throw new Error("Failed to fetch daily summary from Odoo");
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.ensureAuthenticated();
      return true;
    } catch {
      return false;
    }
  }
}

// Singleton instance
export const odooClient = new OdooClient();
