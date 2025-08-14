# Network Access Setup Guide

## Making the Video Streaming App Accessible from Other Devices

### Step 1: Find Your Computer's IP Address

**On Windows:**

```bash
ipconfig
```

Look for "IPv4 Address" under your active network adapter (usually starts with 192.168.x.x or 10.x.x.x)

**On macOS/Linux:**

```bash
ifconfig
# or
ip addr show
```

### Step 2: Start the Development Server

```bash
npm run dev
```

This will start both:

- Next.js web app on `0.0.0.0:3000`
- Mock Odoo server on `0.0.0.0:4001`

### Step 3: Access from Other Devices

Replace `[YOUR_IP]` with your actual IP address:

- **Web Application**: `http://[YOUR_IP]:3000`
- **Mock Odoo API**: `http://[YOUR_IP]:4001`

### Step 4: Configure Environment Variables (Optional)

If you need to customize the Odoo server URL, create a `.env.local` file:

```bash
# .env.local
ODOO_BASE_URL=http://[YOUR_IP]:4001
ODOO_API_KEY=dev-key
```

### Troubleshooting

1. **Firewall Issues**: Make sure Windows Firewall allows connections on ports 3000 and 4001
2. **Network Issues**: Ensure both devices are on the same network
3. **Port Conflicts**: If ports are in use, modify the scripts in package.json

### Security Note

⚠️ **Warning**: This configuration makes your development server accessible to anyone on your local network. Only use this for development and testing on trusted networks.

### Example Usage

If your IP is `192.168.1.100`:

- Web app: `http://192.168.1.100:3000`
- API: `http://192.168.1.100:4001`

### Demo Accounts

Use these accounts to test the application:

- Admin: `admin@example.com` / `password`
- Manager: `manager@example.com` / `password`
- Viewer: `viewer@example.com` / `password`
