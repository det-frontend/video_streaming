# 🛍️ Odoo POS Sales Vouchers API Documentation

## 📋 Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Base URL & Headers](#base-url--headers)
- [Core Endpoints](#core-endpoints)
- [Data Models](#data-models)
- [Implementation Examples](#implementation-examples)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Security Best Practices](#security-best-practices)

---

## 🎯 Overview

The **Odoo POS Sales Vouchers API** provides comprehensive access to Point of Sale sales data, including daily sales reports, payment summaries, product analytics, and financial insights. This API enables you to integrate Odoo POS data with external websites, dashboards, and business intelligence tools.

### Key Features
- ✅ **Real-time Sales Data** - Access live sales information
- ✅ **Comprehensive Reporting** - Detailed sales breakdowns and analytics
- ✅ **Multi-format Support** - JSON, CSV, and PDF export options
- ✅ **Flexible Filtering** - Date ranges, POS configurations, and session-based filtering
- ✅ **Payment Analytics** - Complete payment method breakdowns
- ✅ **Tax Reporting** - Detailed tax calculations and compliance data

---

## 🔐 Authentication

### Session-based Authentication

All API requests require authentication using Odoo's session-based system.

#### Login Request
```http
POST /web/session/authenticate
Content-Type: application/json
```

#### Request Body
```json
{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
        "db": "your_database_name",
        "login": "your_username",
        "password": "your_password"
    },
    "id": 1
}
```

#### Success Response
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "result": {
        "uid": 1,
        "user_context": {
            "lang": "en_US",
            "tz": "UTC"
        },
        "db": "your_database_name",
        "session_id": "session_token_here"
    }
}
```

#### Error Response
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "error": {
        "code": 200,
        "message": "Odoo Server Error",
        "data": {
            "name": "odoo.exceptions.AccessDenied",
            "debug": "Access denied",
            "message": "Access denied",
            "arguments": ["Access denied"]
        }
    }
}
```

### Alternative Authentication Methods

#### 1. API Key Authentication
```http
POST /api/auth/login
Content-Type: application/json

{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
        "api_key": "your_api_key_here",
        "database": "your_database_name"
    },
    "id": 1
}
```

#### 2. OAuth2 Authentication (Enterprise)
```http
POST /auth/oauth2/token
Content-Type: application/x-www-form-urlencoded

grant_type=password&
username=your_username&
password=your_password&
client_id=your_client_id&
client_secret=your_client_secret
```

#### 3. Token-based Authentication
```http
POST /api/auth/token
Content-Type: application/json

{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {
        "username": "your_username",
        "password": "your_password",
        "database": "your_database_name"
    },
    "id": 1
}
```

### Authentication Response Codes

| Code | Status | Description |
|------|--------|-------------|
| 200 | Success | Authentication successful |
| 401 | Unauthorized | Invalid credentials |
| 403 | Forbidden | Access denied |
| 404 | Not Found | Database not found |
| 500 | Server Error | Internal server error |

### Session Management

#### Check Session Status
```http
GET /web/session/get_session_info
Cookie: session_id=your_session_token
```

#### Logout
```http
POST /web/session/destroy
Content-Type: application/json
Cookie: session_id=your_session_token

{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {},
    "id": 1
}
```

#### Refresh Session
```http
POST /web/session/refresh
Content-Type: application/json
Cookie: session_id=your_session_token

{
    "jsonrpc": "2.0",
    "method": "call",
    "params": {},
    "id": 1
}
```

---

## 🌐 Base URL & Headers

### Base URL
```
https://your-odoo-instance.com
```

### Required Headers
```http
Content-Type: application/json
Cookie: session_id=your_session_token
```

---

## 🔌 Core Endpoints

### 1. Get Sales Details Report

Retrieve comprehensive sales details report data for a specific time period.

#### Endpoint
```http
GET /api/pos/sales-details
```

#### Query Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `date_start` | string | No | Start date (YYYY-MM-DD HH:MM:SS) | `2024-01-01 00:00:00` |
| `date_stop` | string | No | End date (YYYY-MM-DD HH:MM:SS) | `2024-01-01 23:59:59` |
| `config_ids` | array | No | POS configuration IDs | `[1,2,3]` |
| `session_ids` | array | No | Session IDs | `[1,2,3]` |

#### Request Example
```http
GET /api/pos/sales-details?date_start=2024-01-01 00:00:00&date_stop=2024-01-01 23:59:59&config_ids=[1,2,3]
```

#### Response Structure
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "result": {
        "currency": {
            "symbol": "$",
            "position": true,
            "total_paid": 5000.00,
            "precision": 2
        },
        "nbr_orders": 25,
        "date_start": "2024-01-01T00:00:00",
        "date_stop": "2024-01-01T23:59:59",
        "session_name": "POS/2024/001",
        "config_names": ["Main Store", "Branch 1"],
        "products": [
            {
                "name": "Electronics",
                "qty": 15,
                "total": 2500.00,
                "products": [
                    {
                        "product_id": 1,
                        "product_name": "Laptop",
                        "barcode": "123456789",
                        "quantity": 5,
                        "price_unit": 500.00,
                        "discount": 10.0,
                        "uom": "Units",
                        "total_paid": 2250.00,
                        "base_amount": 2250.00
                    }
                ]
            }
        ],
        "products_info": {
            "qty": 50,
            "total": 5000.00
        },
        "taxes": [
            {
                "name": "VAT 20%",
                "tax_amount": 500.00,
                "base_amount": 2500.00
            }
        ],
        "payments": [
            {
                "name": "Cash",
                "total": 2000.00
            },
            {
                "name": "Credit Card",
                "total": 1500.00
            }
        ],
        "discount_number": 5,
        "discount_amount": 250.00,
        "total_paid": 5000.00
    }
}
```

### 2. Get Daily Sales Summary

Retrieve a quick overview of daily sales performance.

#### Endpoint
```http
GET /api/pos/daily-summary
```

#### Query Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `date` | string | No | Date (YYYY-MM-DD) - defaults to today | `2024-01-01` |
| `config_ids` | array | No | POS configuration IDs | `[1,2]` |

#### Request Example
```http
GET /api/pos/daily-summary?date=2024-01-01&config_ids=[1,2]
```

#### Response
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "result": {
        "date": "2024-01-01",
        "total_sales": 5000.00,
        "total_orders": 25,
        "average_order_value": 200.00,
        "total_products_sold": 50,
        "payment_breakdown": {
            "cash": 2000.00,
            "credit_card": 1500.00,
            "debit_card": 1000.00,
            "gift_card": 500.00
        },
        "top_selling_products": [
            {
                "product_name": "Laptop",
                "quantity": 5,
                "total_amount": 2250.00
            }
        ],
        "tax_summary": {
            "total_tax": 500.00,
            "tax_rate": 10.0
        },
        "discount_summary": {
            "total_discounts": 250.00,
            "discount_rate": 5.0
        }
    }
}
```

---

## 💻 Implementation Examples

### JavaScript/Node.js

```javascript
class OdooPOSAPI {
    constructor(baseUrl, database, username, password) {
        this.baseUrl = baseUrl;
        this.database = database;
        this.username = username;
        this.password = password;
        this.sessionId = null;
    }

    async authenticate() {
        const response = await fetch(`${this.baseUrl}/web/session/authenticate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                jsonrpc: "2.0",
                method: "call",
                params: {
                    db: this.database,
                    login: this.username,
                    password: this.password
                },
                id: 1
            })
        });

        const data = await response.json();
        if (data.result) {
            this.sessionId = data.result.session_id;
            return true;
        }
        return false;
    }

    async getSalesDetails(dateStart, dateStop, configIds = null) {
        if (!this.sessionId) {
            throw new Error('Not authenticated');
        }

        const params = new URLSearchParams();
        if (dateStart) params.append('date_start', dateStart);
        if (dateStop) params.append('date_stop', dateStop);
        if (configIds) params.append('config_ids', JSON.stringify(configIds));

        const response = await fetch(
            `${this.baseUrl}/api/pos/sales-details?${params}`,
            {
                headers: {
                    'Cookie': `session_id=${this.sessionId}`
                }
            }
        );

        return await response.json();
    }

    async getDailySummary(date = null) {
        if (!date) {
            date = new Date().toISOString().split('T')[0];
        }

        const response = await fetch(
            `${this.baseUrl}/api/pos/daily-summary?date=${date}`,
            {
                headers: {
                    'Cookie': `session_id=${this.sessionId}`
                }
            }
        );

        return await response.json();
    }
}

// Usage
const api = new OdooPOSAPI(
    'https://your-odoo-instance.com',
    'your_database',
    'username',
    'password'
);

async function loadSalesData() {
    if (await api.authenticate()) {
        const salesData = await api.getSalesDetails(
            '2024-01-01 00:00:00',
            '2024-01-01 23:59:59'
        );
        console.log('Sales Data:', salesData);

        const dailySummary = await api.getDailySummary('2024-01-01');
        console.log('Daily Summary:', dailySummary);
    }
}

loadSalesData();
```

## 🔐 Login Implementation Examples

### JavaScript/Node.js

```javascript
class OdooLoginAPI {
    constructor(baseUrl, database) {
        this.baseUrl = baseUrl;
        this.database = database;
        this.sessionId = null;
    }

    // Standard Session Authentication
    async authenticateSession(username, password) {
        try {
            const response = await fetch(`${this.baseUrl}/web/session/authenticate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: "2.0",
                    method: "call",
                    params: {
                        db: this.database,
                        login: username,
                        password: password
                    },
                    id: 1
                })
            });

            const data = await response.json();
            
            if (data.result) {
                this.sessionId = data.result.session_id;
                return {
                    success: true,
                    sessionId: this.sessionId,
                    userId: data.result.uid,
                    userContext: data.result.user_context
                };
            } else {
                return {
                    success: false,
                    error: data.error
                };
            }
        } catch (error) {
            return {
                success: false,
                error: { message: error.message }
            };
        }
    }

    // API Key Authentication
    async authenticateWithAPIKey(apiKey) {
        try {
            const response = await fetch(`${this.baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: "2.0",
                    method: "call",
                    params: {
                        api_key: apiKey,
                        database: this.database
                    },
                    id: 1
                })
            });

            const data = await response.json();
            
            if (data.result) {
                this.sessionId = data.result.session_id;
                return {
                    success: true,
                    sessionId: this.sessionId,
                    token: data.result.access_token
                };
            } else {
                return {
                    success: false,
                    error: data.error
                };
            }
        } catch (error) {
            return {
                success: false,
                error: { message: error.message }
            };
        }
    }

    // OAuth2 Authentication
    async authenticateOAuth2(clientId, clientSecret, username, password) {
        try {
            const formData = new URLSearchParams();
            formData.append('grant_type', 'password');
            formData.append('username', username);
            formData.append('password', password);
            formData.append('client_id', clientId);
            formData.append('client_secret', clientSecret);

            const response = await fetch(`${this.baseUrl}/auth/oauth2/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData
            });

            const data = await response.json();
            
            if (data.access_token) {
                return {
                    success: true,
                    accessToken: data.access_token,
                    refreshToken: data.refresh_token,
                    expiresIn: data.expires_in
                };
            } else {
                return {
                    success: false,
                    error: data
                };
            }
        } catch (error) {
            return {
                success: false,
                error: { message: error.message }
            };
        }
    }

    // Check Session Status
    async checkSessionStatus() {
        if (!this.sessionId) {
            return { valid: false, error: 'No session ID' };
        }

        try {
            const response = await fetch(`${this.baseUrl}/web/session/get_session_info`, {
                headers: {
                    'Cookie': `session_id=${this.sessionId}`
                }
            });

            const data = await response.json();
            return { valid: true, data: data };
        } catch (error) {
            return { valid: false, error: error.message };
        }
    }

    // Logout
    async logout() {
        if (!this.sessionId) {
            return { success: false, error: 'No session ID' };
        }

        try {
            const response = await fetch(`${this.baseUrl}/web/session/destroy`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `session_id=${this.sessionId}`
                },
                body: JSON.stringify({
                    jsonrpc: "2.0",
                    method: "call",
                    params: {},
                    id: 1
                })
            });

            const data = await response.json();
            this.sessionId = null;
            
            return { success: true, data: data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Refresh Session
    async refreshSession() {
        if (!this.sessionId) {
            return { success: false, error: 'No session ID' };
        }

        try {
            const response = await fetch(`${this.baseUrl}/web/session/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `session_id=${this.sessionId}`
                },
                body: JSON.stringify({
                    jsonrpc: "2.0",
                    method: "call",
                    params: {},
                    id: 1
                })
            });

            const data = await response.json();
            return { success: true, data: data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// Usage Examples
const loginAPI = new OdooLoginAPI('https://your-odoo-instance.com', 'your_database');

// Session Authentication
async function loginWithSession() {
    const result = await loginAPI.authenticateSession('username', 'password');
    if (result.success) {
        console.log('Login successful:', result.sessionId);
        return result.sessionId;
    } else {
        console.error('Login failed:', result.error);
    }
}

// API Key Authentication
async function loginWithAPIKey() {
    const result = await loginAPI.authenticateWithAPIKey('your_api_key');
    if (result.success) {
        console.log('API Key login successful:', result.token);
        return result.token;
    } else {
        console.error('API Key login failed:', result.error);
    }
}

// OAuth2 Authentication
async function loginWithOAuth2() {
    const result = await loginAPI.authenticateOAuth2(
        'client_id',
        'client_secret',
        'username',
        'password'
    );
    if (result.success) {
        console.log('OAuth2 login successful:', result.accessToken);
        return result.accessToken;
    } else {
        console.error('OAuth2 login failed:', result.error);
    }
}
```

### Python

```python
import requests
import json
from datetime import datetime
from typing import Optional, Dict, Any

class OdooLoginAPI:
    def __init__(self, base_url: str, database: str):
        self.base_url = base_url
        self.database = database
        self.session_id = None
        self.session = requests.Session()

    def authenticate_session(self, username: str, password: str) -> Dict[str, Any]:
        """Authenticate using session-based method"""
        url = f"{self.base_url}/web/session/authenticate"
        data = {
            "jsonrpc": "2.0",
            "method": "call",
            "params": {
                "db": self.database,
                "login": username,
                "password": password
            },
            "id": 1
        }

        try:
            response = self.session.post(url, json=data)
            result = response.json()

            if 'result' in result:
                self.session_id = result['result']['session_id']
                return {
                    'success': True,
                    'session_id': self.session_id,
                    'user_id': result['result']['uid'],
                    'user_context': result['result']['user_context']
                }
            else:
                return {
                    'success': False,
                    'error': result.get('error', {})
                }
        except Exception as e:
            return {
                'success': False,
                'error': {'message': str(e)}
            }

    def authenticate_with_api_key(self, api_key: str) -> Dict[str, Any]:
        """Authenticate using API key"""
        url = f"{self.base_url}/api/auth/login"
        data = {
            "jsonrpc": "2.0",
            "method": "call",
            "params": {
                "api_key": api_key,
                "database": self.database
            },
            "id": 1
        }

        try:
            response = self.session.post(url, json=data)
            result = response.json()

            if 'result' in result:
                self.session_id = result['result']['session_id']
                return {
                    'success': True,
                    'session_id': self.session_id,
                    'token': result['result'].get('access_token')
                }
            else:
                return {
                    'success': False,
                    'error': result.get('error', {})
                }
        except Exception as e:
            return {
                'success': False,
                'error': {'message': str(e)}
            }

    def authenticate_oauth2(self, client_id: str, client_secret: str, 
                          username: str, password: str) -> Dict[str, Any]:
        """Authenticate using OAuth2"""
        url = f"{self.base_url}/auth/oauth2/token"
        data = {
            'grant_type': 'password',
            'username': username,
            'password': password,
            'client_id': client_id,
            'client_secret': client_secret
        }

        try:
            response = self.session.post(url, data=data)
            result = response.json()

            if 'access_token' in result:
                return {
                    'success': True,
                    'access_token': result['access_token'],
                    'refresh_token': result.get('refresh_token'),
                    'expires_in': result.get('expires_in')
                }
            else:
                return {
                    'success': False,
                    'error': result
                }
        except Exception as e:
            return {
                'success': False,
                'error': {'message': str(e)}
            }

    def check_session_status(self) -> Dict[str, Any]:
        """Check if current session is valid"""
        if not self.session_id:
            return {'valid': False, 'error': 'No session ID'}

        url = f"{self.base_url}/web/session/get_session_info"
        headers = {'Cookie': f'session_id={self.session_id}'}

        try:
            response = self.session.get(url, headers=headers)
            result = response.json()
            return {'valid': True, 'data': result}
        except Exception as e:
            return {'valid': False, 'error': str(e)}

    def logout(self) -> Dict[str, Any]:
        """Logout and destroy session"""
        if not self.session_id:
            return {'success': False, 'error': 'No session ID'}

        url = f"{self.base_url}/web/session/destroy"
        data = {
            "jsonrpc": "2.0",
            "method": "call",
            "params": {},
            "id": 1
        }
        headers = {'Cookie': f'session_id={self.session_id}'}

        try:
            response = self.session.post(url, json=data, headers=headers)
            result = response.json()
            self.session_id = None
            return {'success': True, 'data': result}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def refresh_session(self) -> Dict[str, Any]:
        """Refresh current session"""
        if not self.session_id:
            return {'success': False, 'error': 'No session ID'}

        url = f"{self.base_url}/web/session/refresh"
        data = {
            "jsonrpc": "2.0",
            "method": "call",
            "params": {},
            "id": 1
        }
        headers = {'Cookie': f'session_id={self.session_id}'}

        try:
            response = self.session.post(url, json=data, headers=headers)
            result = response.json()
            return {'success': True, 'data': result}
        except Exception as e:
            return {'success': False, 'error': str(e)}

# Usage Examples
login_api = OdooLoginAPI('https://your-odoo-instance.com', 'your_database')

# Session Authentication
def login_with_session():
    result = login_api.authenticate_session('username', 'password')
    if result['success']:
        print(f"Login successful: {result['session_id']}")
        return result['session_id']
    else:
        print(f"Login failed: {result['error']}")

# API Key Authentication
def login_with_api_key():
    result = login_api.authenticate_with_api_key('your_api_key')
    if result['success']:
        print(f"API Key login successful: {result['token']}")
        return result['token']
    else:
        print(f"API Key login failed: {result['error']}")

# OAuth2 Authentication
def login_with_oauth2():
    result = login_api.authenticate_oauth2(
        'client_id',
        'client_secret',
        'username',
        'password'
    )
    if result['success']:
        print(f"OAuth2 login successful: {result['access_token']}")
        return result['access_token']
    else:
        print(f"OAuth2 login failed: {result['error']}")
```

### PHP

```php
<?php

class OdooLoginAPI {
    private $baseUrl;
    private $database;
    private $sessionId;
    private $ch;

    public function __construct($baseUrl, $database) {
        $this->baseUrl = $baseUrl;
        $this->database = $database;
        $this->sessionId = null;
        $this->ch = curl_init();
    }

    public function authenticateSession($username, $password) {
        $url = $this->baseUrl . '/web/session/authenticate';
        $data = [
            'jsonrpc' => '2.0',
            'method' => 'call',
            'params' => [
                'db' => $this->database,
                'login' => $username,
                'password' => $password
            ],
            'id' => 1
        ];

        $response = $this->makeRequest($url, 'POST', $data);
        $result = json_decode($response, true);

        if (isset($result['result'])) {
            $this->sessionId = $result['result']['session_id'];
            return [
                'success' => true,
                'session_id' => $this->sessionId,
                'user_id' => $result['result']['uid'],
                'user_context' => $result['result']['user_context']
            ];
        }
        return [
            'success' => false,
            'error' => $result['error'] ?? []
        ];
    }

    public function authenticateWithAPIKey($apiKey) {
        $url = $this->baseUrl . '/api/auth/login';
        $data = [
            'jsonrpc' => '2.0',
            'method' => 'call',
            'params' => [
                'api_key' => $apiKey,
                'database' => $this->database
            ],
            'id' => 1
        ];

        $response = $this->makeRequest($url, 'POST', $data);
        $result = json_decode($response, true);

        if (isset($result['result'])) {
            $this->sessionId = $result['result']['session_id'];
            return [
                'success' => true,
                'session_id' => $this->sessionId,
                'token' => $result['result']['access_token'] ?? null
            ];
        }
        return [
            'success' => false,
            'error' => $result['error'] ?? []
        ];
    }

    public function authenticateOAuth2($clientId, $clientSecret, $username, $password) {
        $url = $this->baseUrl . '/auth/oauth2/token';
        $data = http_build_query([
            'grant_type' => 'password',
            'username' => $username,
            'password' => $password,
            'client_id' => $clientId,
            'client_secret' => $clientSecret
        ]);

        $response = $this->makeRequest($url, 'POST', $data, [
            'Content-Type: application/x-www-form-urlencoded'
        ]);
        $result = json_decode($response, true);

        if (isset($result['access_token'])) {
            return [
                'success' => true,
                'access_token' => $result['access_token'],
                'refresh_token' => $result['refresh_token'] ?? null,
                'expires_in' => $result['expires_in'] ?? null
            ];
        }
        return [
            'success' => false,
            'error' => $result
        ];
    }

    public function checkSessionStatus() {
        if (!$this->sessionId) {
            return ['valid' => false, 'error' => 'No session ID'];
        }

        $url = $this->baseUrl . '/web/session/get_session_info';
        $headers = ['Cookie: session_id=' . $this->sessionId];

        $response = $this->makeRequest($url, 'GET', null, $headers);
        $result = json_decode($response, true);

        return ['valid' => true, 'data' => $result];
    }

    public function logout() {
        if (!$this->sessionId) {
            return ['success' => false, 'error' => 'No session ID'];
        }

        $url = $this->baseUrl . '/web/session/destroy';
        $data = [
            'jsonrpc' => '2.0',
            'method' => 'call',
            'params' => [],
            'id' => 1
        ];
        $headers = ['Cookie: session_id=' . $this->sessionId];

        $response = $this->makeRequest($url, 'POST', $data, $headers);
        $result = json_decode($response, true);
        $this->sessionId = null;

        return ['success' => true, 'data' => $result];
    }

    public function refreshSession() {
        if (!$this->sessionId) {
            return ['success' => false, 'error' => 'No session ID'];
        }

        $url = $this->baseUrl . '/web/session/refresh';
        $data = [
            'jsonrpc' => '2.0',
            'method' => 'call',
            'params' => [],
            'id' => 1
        ];
        $headers = ['Cookie: session_id=' . $this->sessionId];

        $response = $this->makeRequest($url, 'POST', $data, $headers);
        $result = json_decode($response, true);

        return ['success' => true, 'data' => $result];
    }

    private function makeRequest($url, $method = 'GET', $data = null, $headers = []) {
        curl_setopt($this->ch, CURLOPT_URL, $url);
        curl_setopt($this->ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($this->ch, CURLOPT_CUSTOMREQUEST, $method);

        if ($data) {
            curl_setopt($this->ch, CURLOPT_POSTFIELDS, $data);
        }

        if ($headers) {
            curl_setopt($this->ch, CURLOPT_HTTPHEADER, $headers);
        }

        $response = curl_exec($this->ch);
        
        if (curl_errno($this->ch)) {
            throw new Exception('Curl error: ' . curl_error($this->ch));
        }

        return $response;
    }

    public function __destruct() {
        curl_close($this->ch);
    }
}

// Usage Examples
$loginAPI = new OdooLoginAPI('https://your-odoo-instance.com', 'your_database');

// Session Authentication
function loginWithSession() {
    global $loginAPI;
    $result = $loginAPI->authenticateSession('username', 'password');
    if ($result['success']) {
        echo "Login successful: " . $result['session_id'] . "\n";
        return $result['session_id'];
    } else {
        echo "Login failed: " . json_encode($result['error']) . "\n";
    }
}

// API Key Authentication
function loginWithAPIKey() {
    global $loginAPI;
    $result = $loginAPI->authenticateWithAPIKey('your_api_key');
    if ($result['success']) {
        echo "API Key login successful: " . $result['token'] . "\n";
        return $result['token'];
    } else {
        echo "API Key login failed: " . json_encode($result['error']) . "\n";
    }
}

// OAuth2 Authentication
function loginWithOAuth2() {
    global $loginAPI;
    $result = $loginAPI->authenticateOAuth2(
        'client_id',
        'client_secret',
        'username',
        'password'
    );
    if ($result['success']) {
        echo "OAuth2 login successful: " . $result['access_token'] . "\n";
        return $result['access_token'];
    } else {
        echo "OAuth2 login failed: " . json_encode($result['error']) . "\n";
    }
}
?>
```

### Python
    def __init__(self, base_url: str, database: str, username: str, password: str):
        self.base_url = base_url
        self.database = database
        self.username = username
        self.password = password
        self.session_id = None
        self.session = requests.Session()

    def authenticate(self) -> bool:
        """Authenticate with Odoo"""
        url = f"{self.base_url}/web/session/authenticate"
        data = {
            "jsonrpc": "2.0",
            "method": "call",
            "params": {
                "db": self.database,
                "login": self.username,
                "password": self.password
            },
            "id": 1
        }

        response = self.session.post(url, json=data)
        result = response.json()

        if 'result' in result:
            self.session_id = result['result']['session_id']
            return True
        return False

    def get_sales_details(
        self,
        date_start: Optional[str] = None,
        date_stop: Optional[str] = None,
        config_ids: Optional[List[int]] = None
    ) -> Dict[str, Any]:
        """Get sales details report"""
        if not self.session_id:
            raise Exception("Not authenticated")

        url = f"{self.base_url}/api/pos/sales-details"
        params = {}

        if date_start:
            params['date_start'] = date_start
        if date_stop:
            params['date_stop'] = date_stop
        if config_ids:
            params['config_ids'] = json.dumps(config_ids)

        response = self.session.get(url, params=params)
        return response.json()

    def get_daily_summary(self, date: Optional[str] = None) -> Dict[str, Any]:
        """Get daily sales summary"""
        if not date:
            date = datetime.now().strftime('%Y-%m-%d')

        url = f"{self.base_url}/api/pos/daily-summary"
        params = {'date': date}

        response = self.session.get(url, params=params)
        return response.json()

# Usage
api = OdooPOSAPI(
    'https://your-odoo-instance.com',
    'your_database',
    'username',
    'password'
)

if api.authenticate():
    sales_data = api.get_sales_details(
        '2024-01-01 00:00:00',
        '2024-01-01 23:59:59'
    )
    print("Sales Data:", sales_data)

    daily_summary = api.get_daily_summary('2024-01-01')
    print("Daily Summary:", daily_summary)
```

---

## ⚠️ Error Handling

### Common Error Responses

#### Authentication Error
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "error": {
        "code": 200,
        "message": "Odoo Server Error",
        "data": {
            "name": "odoo.exceptions.AccessDenied",
            "debug": "Access denied",
            "message": "Access denied"
        }
    }
}
```

#### Invalid Parameters
```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "error": {
        "code": 400,
        "message": "Invalid parameters",
        "data": {
            "details": "Date format must be YYYY-MM-DD HH:MM:SS"
        }
    }
}
```

---

## 🔒 Security Best Practices

### 1. Authentication Security
- ✅ Use HTTPS for all API calls
- ✅ Store credentials securely (environment variables)
- ✅ Implement session timeout handling
- ✅ Use API keys for production environments

### 2. Data Protection
- ✅ Validate all input parameters
- ✅ Sanitize data before processing
- ✅ Implement proper error handling
- ✅ Log API access for audit purposes

### 3. Network Security
- ✅ Use HTTPS/TLS encryption
- ✅ Implement CORS headers appropriately
- ✅ Use secure headers (HSTS, CSP)
- ✅ Validate SSL certificates

---

## 📞 Support & Contact

### Getting Help
- **Documentation**: [Odoo POS Documentation](https://www.odoo.com/documentation/16.0/applications/sales/point_of_sale.html)
- **Community**: [Odoo Community Forum](https://www.odoo.com/forum/help-1)
- **Support**: [Odoo Support](https://www.odoo.com/support)

---

## 📝 License

This API documentation is provided under the **MIT License**. Please refer to Odoo's licensing terms for the actual API usage.

---

*Last updated: January 15, 2024*
