# Odoo POS Integration Guide

This document describes the integration between the video streaming application and the Odoo POS system.

## Overview

The application integrates with a real Odoo server to:

- Authenticate users using Odoo's session-based authentication
- Fetch POS sales data and convert it to vouchers
- Maintain user sessions for API calls

## Architecture

```
Frontend (Next.js) → API Routes → Odoo Client → Odoo Server (Real)
```

## Authentication Flow

1. **Login Request**: User provides email/password
2. **Odoo Authentication**: Backend authenticates with Odoo server
3. **Session Creation**: Odoo returns session ID, backend creates JWT token
4. **Cookie Storage**: Both JWT and Odoo session stored in secure cookies
5. **API Calls**: Backend uses Odoo session for data requests

## Data Flow

1. **Frontend Request**: User requests vouchers with filters
2. **API Route**: Validates JWT token, extracts Odoo session
3. **Odoo Client**: Uses session to call Odoo RPC API
4. **Data Transformation**: Converts POS orders to voucher format
5. **Response**: Returns paginated voucher data to frontend

## Configuration

### Environment Variables

```bash
# Odoo Server Configuration
ODOO_BASE_URL=http://192.168.1.196:8069
ODOO_DATABASE=odoo_db
ODOO_USERNAME=your_odoo_username
ODOO_PASSWORD=your_odoo_password

# Authentication
AUTH_SECRET=your-jwt-secret
AUTH_JWT_EXPIRES=1d
```

### Odoo Server Requirements

- Odoo 16+ with POS module enabled
- User accounts with appropriate permissions
- Network access from application server
- RPC API endpoints available

## API Endpoints

### Authentication

- `POST /api/auth/login` - Authenticate with Odoo
- `POST /api/auth/logout` - Destroy sessions
- `GET /api/auth/me` - Get current user

### Vouchers

- `GET /api/v1/vouchers` - List vouchers (fetches from Odoo)
- `GET /api/v1/vouchers/[id]` - Get single voucher

## Error Handling

- **Authentication Failures**: Returns 401 with error message
- **Odoo Connection Issues**: Returns 500 with connection error
- **Session Expiry**: Automatically re-authenticates or returns 401
- **Data Transformation Errors**: Returns 500 with transformation error

## Security Considerations

- **Session Management**: Odoo sessions are validated before use
- **Cookie Security**: HttpOnly, secure, sameSite cookies
- **Role-based Access**: User roles determined by Odoo groups
- **Rate Limiting**: Applied to all API endpoints
- **Input Validation**: All parameters validated before Odoo calls

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check Odoo server credentials
   - Verify database name and user permissions
   - Check network connectivity

2. **Session Expired**
   - User needs to re-login
   - Check Odoo session timeout settings

3. **No Data Returned**
   - Verify POS module is enabled
   - Check user has access to POS data
   - Verify date filters are correct

### Debug Mode

Enable debug logging by setting:

```bash
DEBUG=odoo:*
```

## Production Deployment

1. **Environment Setup**
   - Configure production Odoo server
   - Set strong authentication secrets
   - Enable HTTPS for all connections

2. **Monitoring**
   - Monitor Odoo server connectivity
   - Track authentication success rates
   - Monitor API response times

3. **Backup**
   - Ensure Odoo server has proper backups
   - Backup application configuration
   - Monitor session storage

## Migration from Mock Server

If migrating from the mock Odoo server:

1. **Update Configuration**
   - Change `ODOO_BASE_URL` to real server
   - Update database and credentials
   - Test authentication flow

2. **Data Validation**
   - Verify POS data structure matches expectations
   - Test voucher transformation logic
   - Validate user role mapping

3. **Performance Testing**
   - Test with real data volumes
   - Monitor API response times
   - Optimize queries if needed
