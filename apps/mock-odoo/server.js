const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 4001;

// Middleware
app.use(cors());
app.use(express.json());

// Load seed data
let vouchers = [];
try {
  const seedData = fs.readFileSync(path.join(__dirname, "seed.json"), "utf8");
  vouchers = JSON.parse(seedData);
  console.log(`Loaded ${vouchers.length} vouchers from seed data`);
} catch (error) {
  console.error("Failed to load seed data:", error);
  // Generate some basic test data
  vouchers = [
    {
      voucher_id: "VCH2025-000001",
      cashier: "Alice Johnson",
      camera_id: 1,
      open_time: new Date(Date.now() - 3600000).toISOString(),
      close_time: new Date(Date.now() - 3500000).toISOString(),
      amount: 45.67,
    },
    {
      voucher_id: "VCH2025-000002",
      cashier: "Bob Smith",
      camera_id: 2,
      open_time: new Date(Date.now() - 7200000).toISOString(),
      close_time: new Date(Date.now() - 7100000).toISOString(),
      amount: 123.45,
    },
  ];
}

// Auth middleware (simple API key check)
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const expectedKey = process.env.ODOO_API_KEY || "dev-key";

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ error: "Missing or invalid authorization header" });
  }

  const token = authHeader.substring(7);
  if (token !== expectedKey) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  next();
};

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Get vouchers with filtering and pagination
app.get("/odoo/v1/vouchers", authMiddleware, (req, res) => {
  try {
    let filteredVouchers = [...vouchers];

    // Apply filters
    const {
      search,
      date_from,
      date_to,
      cashier,
      camera_id,
      page = 1,
      page_size = 20,
    } = req.query;

    if (search) {
      filteredVouchers = filteredVouchers.filter((v) =>
        v.voucher_id.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (date_from) {
      const fromDate = new Date(date_from);
      filteredVouchers = filteredVouchers.filter(
        (v) => new Date(v.open_time) >= fromDate
      );
    }

    if (date_to) {
      const toDate = new Date(date_to);
      toDate.setHours(23, 59, 59, 999); // End of day
      filteredVouchers = filteredVouchers.filter(
        (v) => new Date(v.open_time) <= toDate
      );
    }

    if (cashier) {
      filteredVouchers = filteredVouchers.filter((v) =>
        v.cashier.toLowerCase().includes(cashier.toLowerCase())
      );
    }

    if (camera_id) {
      filteredVouchers = filteredVouchers.filter(
        (v) => v.camera_id === parseInt(camera_id)
      );
    }

    // Pagination
    const pageNum = parseInt(page);
    const pageSizeNum = Math.min(parseInt(page_size), 100);
    const startIndex = (pageNum - 1) * pageSizeNum;
    const endIndex = startIndex + pageSizeNum;

    const paginatedVouchers = filteredVouchers.slice(startIndex, endIndex);

    res.json({
      items: paginatedVouchers,
      page: pageNum,
      page_size: pageSizeNum,
      total: filteredVouchers.length,
    });
  } catch (error) {
    console.error("Error fetching vouchers:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single voucher
app.get("/odoo/v1/vouchers/:id", authMiddleware, (req, res) => {
  try {
    const voucher = vouchers.find((v) => v.voucher_id === req.params.id);

    if (!voucher) {
      return res.status(404).json({ error: "Voucher not found" });
    }

    res.json(voucher);
  } catch (error) {
    console.error("Error fetching voucher:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Mock Odoo server running on port ${PORT}`);
  console.log(`Health check: http://0.0.0.0:${PORT}/health`);
  console.log(`Vouchers endpoint: http://0.0.0.0:${PORT}/odoo/v1/vouchers`);
  console.log(`Network accessible at: http://[YOUR_IP]:${PORT}`);
});
