import axios, { AxiosInstance } from 'axios'
import { z } from 'zod'

// Zod schemas for type safety
export const VoucherSchema = z.object({
  voucher_id: z.string(),
  cashier: z.string(),
  camera_id: z.number(),
  open_time: z.string().datetime(),
  close_time: z.string().datetime(),
  amount: z.number().optional()
})

export const VouchersResponseSchema = z.object({
  items: z.array(VoucherSchema),
  page: z.number(),
  page_size: z.number(),
  total: z.number()
})

export type Voucher = z.infer<typeof VoucherSchema>
export type VouchersResponse = z.infer<typeof VouchersResponseSchema>

export interface VoucherFilters {
  search?: string
  date_from?: string
  date_to?: string
  cashier?: string
  camera_id?: number
  page?: number
  page_size?: number
}

class OdooClient {
  private client: AxiosInstance
  private baseUrl: string
  private apiKey: string

  constructor() {
    this.baseUrl = process.env.ODOO_BASE_URL || 'http://localhost:4001'
    this.apiKey = process.env.ODOO_API_KEY || 'dev-key'
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    })

    // Add retry logic
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const config = error.config
        if (!config || config.retry === false) {
          throw error
        }

        config.retryCount = config.retryCount || 0
        if (config.retryCount >= 3) {
          throw error
        }

        config.retryCount++
        await new Promise(resolve => setTimeout(resolve, 1000 * config.retryCount))
        return this.client(config)
      }
    )
  }

  async getVouchers(filters: VoucherFilters = {}): Promise<VouchersResponse> {
    try {
      const params = new URLSearchParams()
      
      if (filters.search) params.append('search', filters.search)
      if (filters.date_from) params.append('date_from', filters.date_from)
      if (filters.date_to) params.append('date_to', filters.date_to)
      if (filters.cashier) params.append('cashier', filters.cashier)
      if (filters.camera_id) params.append('camera_id', filters.camera_id.toString())
      if (filters.page) params.append('page', filters.page.toString())
      if (filters.page_size) params.append('page_size', filters.page_size.toString())

      const response = await this.client.get(`/odoo/v1/vouchers?${params.toString()}`)
      return VouchersResponseSchema.parse(response.data)
    } catch (error) {
      console.error('Error fetching vouchers from Odoo:', error)
      throw new Error('Failed to fetch vouchers from Odoo')
    }
  }

  async getVoucher(voucherId: string): Promise<Voucher> {
    try {
      const response = await this.client.get(`/odoo/v1/vouchers/${voucherId}`)
      return VoucherSchema.parse(response.data)
    } catch (error) {
      console.error(`Error fetching voucher ${voucherId} from Odoo:`, error)
      throw new Error(`Failed to fetch voucher ${voucherId} from Odoo`)
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.get('/health')
      return true
    } catch {
      return false
    }
  }
}

// Singleton instance
export const odooClient = new OdooClient()