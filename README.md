# Voucher-Linked CCTV Playback Web App

A production-ready Next.js 14 application that allows authorized users to search sales vouchers and instantly stream CCTV footage covering the exact cash drawer open→close window linked to each voucher.

## Features

- **Authentication**: Odoo server integration with role-based access
- **Voucher Management**: View and search POS vouchers with filtering
- **CCTV Integration**: HLS video streaming with NVR support
- **Real-time Data**: Live POS data from Odoo server
- **Responsive UI**: Modern interface with Tailwind CSS
- **Security**: JWT authentication with secure session management

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, TailwindCSS, shadcn/ui
- **Authentication**: JWT-based auth with role-based access control
- **Video**: HLS streaming with HLS.js, FFmpeg for video processing
- **API**: RESTful API with Zod validation and rate limiting
- **Development**: Mock Odoo server with seed data

## Quick Start

### Prerequisites

- Node.js 20+
- Docker and Docker Compose (recommended)
- FFmpeg (if running locally without Docker)

### Option 1: Docker Compose (Recommended)

1. **Clone and setup**:

   ```bash
   git clone <repository-url>
   cd voucher-cctv-app
   cp .env.example .env
   ```

2. **Start services**:

   ```bash
   docker-compose up -d
   ```

3. **Access the application**:
   - Web App: http://localhost:3000

### Option 2: Local Development

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure Odoo connection**:
   Create a `.env.local` file with your Odoo server credentials:

   ```bash
   ODOO_BASE_URL=http://192.168.1.196:8069
   ODOO_DATABASE=odoo_db
   ODOO_USERNAME=your_odoo_username
   ODOO_PASSWORD=your_odoo_password
   ```

3. **Start development server**:
   ```bash
   npm run dev
   ```

## Odoo Integration

This application integrates with a real Odoo server for authentication and POS data:

- **Authentication**: Uses Odoo's session-based authentication system
- **User Management**: User roles determined by Odoo user groups
- **POS Data**: Fetches real POS orders and converts them to vouchers
- **Session Management**: Maintains Odoo sessions for API calls

### Odoo Server Requirements

- Odoo 16+ with POS module enabled
- User accounts with appropriate permissions
- Network access from the application server

## Demo Accounts

The application now uses real Odoo user accounts. Please use your Odoo server credentials to log in.

> **Note**: Only Admin and Manager roles can view CCTV footage. Viewers can only see voucher metadata.

## Environment Configuration

Key environment variables (see `.env.example` for complete list):

```bash
# Video Processing Mode
VIDEO_MODE=ffmpeg                    # "proxy" or "ffmpeg"

# NVR Configuration
NVR_BASE_URL=http://192.168.1.10     # For proxy mode
NVR_STORAGE_PATH=/mnt/nvr            # For ffmpeg mode

# Security
AUTH_SECRET=your-secret-key
RATE_LIMIT_MAX_REQUESTS=10

# Video Settings
HLS_MAX_DURATION_SECONDS=120
HLS_SEGMENT_DURATION=2
HLS_CLEANUP_TTL_MINUTES=15
```

## API Endpoints

### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Vouchers

- `GET /api/v1/vouchers` - List vouchers with filtering
- `GET /api/v1/vouchers/[id]` - Get voucher details
- `GET /api/v1/vouchers/[id]/play.m3u8` - HLS playlist
- `GET /api/v1/vouchers/[id]/segment-[n].ts` - HLS segments
- `GET /api/v1/vouchers/[id]/download.mp4` - Download MP4 (planned)

### System

- `GET /api/health` - Health check
- `GET /api/config` - Public configuration

## Video Processing Modes

### FFmpeg Mode (Default)

- Generates HLS streams on-demand using FFmpeg
- Creates test pattern videos for demonstration
- Automatic cleanup of temporary files
- Suitable for development and testing

### Proxy Mode (Production)

- Integrates with NVR HTTP APIs
- Proxies and transmuxes existing video streams
- Requires NVR-specific implementation
- Suitable for production deployments

## Security Features

- **Authentication**: JWT-based with secure cookies
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: Per-user and per-endpoint limits
- **Input Validation**: Zod schemas for all inputs
- **Security Headers**: CSP, HSTS, X-Frame-Options, etc.
- **Audit Logging**: All video access is logged
- **Path Traversal Protection**: Secure file serving

## Development

### Running Tests

```bash
npm test              # Unit tests
npm run test:e2e      # End-to-end tests
npm run type-check    # TypeScript checking
```

### Code Quality

```bash
npm run lint          # ESLint
npm run format        # Prettier
```

### Mock Data

```bash
npm run seed          # Regenerate mock voucher data
```

## Production Deployment

### Docker Production Build

```bash
# Build production image
docker build -t voucher-cctv:latest .

# Run with production environment
docker run -d \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL=postgresql://... \
  -v /srv/nvr:/mnt/nvr:ro \
  voucher-cctv:latest
```

### Environment Setup

1. Set strong `AUTH_SECRET` and `NEXTAUTH_SECRET`
2. Configure production database (PostgreSQL recommended)
3. Set up NVR integration (proxy mode)
4. Configure HTTPS with reverse proxy
5. Set up monitoring and logging

## NVR Integration

### Supported Modes

1. **FFmpeg Mode**: Processes video files from mounted storage
2. **Proxy Mode**: Integrates with NVR HTTP APIs (requires implementation)

### Adding NVR Support

To add support for your NVR system:

1. Implement the proxy strategy in `lib/nvr.ts`
2. Add NVR-specific authentication and API calls
3. Handle different video formats and streaming protocols
4. Test with your specific NVR model

## Monitoring & Observability

### Health Checks

- Application: `GET /api/health`
- Docker: Built-in healthcheck
- Services: Odoo and NVR connectivity

### Logging

- Structured JSON logs
- Request/response logging
- Video access audit trail
- Error tracking and reporting

### Metrics (Planned)

- Active video streams
- FFmpeg processing time
- API response times
- User activity metrics

## Troubleshooting

### Common Issues

1. **Video not playing**:
   - Check FFmpeg installation: `ffmpeg -version`
   - Verify HLS temp directory permissions
   - Check browser console for HLS.js errors

2. **Authentication issues**:
   - Verify JWT secret configuration
   - Check cookie settings and HTTPS
   - Confirm user roles and permissions

3. **Performance issues**:
   - Monitor FFmpeg processes
   - Check disk space for HLS temp files
   - Review rate limiting settings

### Debug Mode

```bash
# Enable debug logging
NODE_ENV=development npm run dev

# Check health status
curl http://localhost:3000/api/health
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:

- Check the troubleshooting section
- Review the API documentation
- Open an issue on GitHub
- Contact the development team

---

**Note**: This application is designed for internal use with proper security measures. Ensure all security configurations are properly set before deploying to production.
