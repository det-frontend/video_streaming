# Network Setup Guide

This guide explains the network configuration for the video streaming application.

## Network Architecture

```
Internet → Router → Application Server → Odoo Server
                    ↓
                NVR System
```

## Port Configuration

### Application Server

- **Web Application**: `0.0.0.0:3000`
- **Health Check**: `http://[YOUR_IP]:3000/api/health`

### External Services

- **Odoo Server**: `192.168.1.196:8069`
- **NVR System**: `192.168.1.10:80` (or your NVR IP)

## Network Requirements

### Outbound Connections

The application server needs to connect to:

- **Odoo Server**: For authentication and POS data
- **NVR System**: For video streams (if using proxy mode)

### Inbound Connections

The application server accepts connections on:

- **Port 3000**: Web application and API

## Firewall Configuration

### Application Server Firewall

```bash
# Allow inbound HTTP traffic
sudo ufw allow 3000/tcp

# Allow outbound connections to Odoo
sudo ufw allow out 8069/tcp

# Allow outbound connections to NVR
sudo ufw allow out 80/tcp
```

### Router Configuration

- Forward port 3000 to your application server
- Ensure Odoo server (192.168.1.196) is accessible
- Configure NVR system access if needed

## DNS Configuration

### Local Development

- **Application**: `http://localhost:3000`
- **Odoo Server**: `http://192.168.1.196:8069`

### Production

- **Application**: `https://your-domain.com`
- **Odoo Server**: `https://odoo.your-domain.com`

## Security Considerations

### Network Security

- Use HTTPS for all external connections
- Implement proper firewall rules
- Monitor network traffic
- Use VPN for secure connections

### Access Control

- Restrict access to application server
- Use strong authentication
- Monitor login attempts
- Implement rate limiting

## Troubleshooting

### Connection Issues

1. **Check Odoo Server Connectivity**

   ```bash
   curl -I http://192.168.1.196:8069
   ```

2. **Check NVR Connectivity**

   ```bash
   curl -I http://192.168.1.10
   ```

3. **Check Application Health**
   ```bash
   curl -I http://localhost:3000/api/health
   ```

### Network Diagnostics

```bash
# Test connectivity
ping 192.168.1.196

# Check port accessibility
telnet 192.168.1.196 8069

# Monitor network traffic
tcpdump -i any port 3000
```

## Performance Optimization

### Network Optimization

- Use local network for Odoo and NVR connections
- Implement connection pooling
- Monitor bandwidth usage
- Optimize video streaming settings

### Load Balancing

- Consider load balancer for high traffic
- Implement health checks
- Monitor server resources
- Plan for scalability
