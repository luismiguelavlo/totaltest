# SCI API Endpoints Documentation

## 📋 Overview

This document describes the external API endpoints used by the TOTAL Backend application to communicate with the **SCI (Sistema de Cobro Integrado)** payment gateway.

## 🔗 Base URL

All endpoints are relative to the base URL configured in the environment variable:

```bash
NEXT_PUBLIC_TOTAL_SCI_API_URL=http://pagossi.sycpruebas.com/SCITOTAL
```

## 🔐 Authentication

The SCI API uses a two-step authentication process:

1. **Token Generation**: Obtain an authentication token
2. **Bearer Token**: Use the token for subsequent API calls

## 📡 Endpoints

### 1. Authentication Endpoint

**Endpoint:** `POST /Autenticacion`

**Purpose:** Authenticate with the SCI API and obtain an access token for subsequent requests.

**URL:** `${NEXT_PUBLIC_TOTAL_SCI_API_URL}/Autenticacion`

**Headers:**

```http
Content-Type: application/x-www-form-urlencoded
```

**Request Body:**

```json
{
  "Username": "usr_total_fintrace",
  "Password": "PruebasTotal123"
}
```

**Environment Variables Required:**

- `UAPI`: Your SCI API username
- `PAPI`: Your SCI API password

**Response:**

```json
{
  "response": {
    "errorCount": 0,
    "description": []
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Response:**

```json
{
  "response": {
    "errorCount": 1,
    "description": ["Invalid credentials"]
  },
  "token": ""
}
```

### 2. Create Transaction Endpoint

**Endpoint:** `POST /TotalApp/CrearTransaccion`

**Purpose:** Create a payment transaction and generate a checkout URL for the customer.

**URL:** `${NEXT_PUBLIC_TOTAL_SCI_API_URL}/TotalApp/CrearTransaccion`

**Headers:**

```http
Authorization: Bearer {authentication_token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "email": "customer@example.com",
  "valorTotal": "100000",
  "iva": "19000",
  "descripcionPago": "Payment for services",
  "idParametro": "123",
  "idCliente": "127",
  "dispersion": [
    {
      "palabraClave": "RECAUDO_TRANSITO_BUCARAMANGA",
      "referencia": "REF001",
      "valor": "50000",
      "impuesto": "9500",
      "descripcion": "Traffic fine payment",
      "liquidacion": "LIQ001"
    }
  ],
  "paymentId": "dbf6ce01-ff6d-4d7b-b765-1ba306b545d8"
}
```

**Request Fields:**

| Field             | Type   | Required | Description                            |
| ----------------- | ------ | -------- | -------------------------------------- |
| `email`           | string | ✅       | Customer's email address               |
| `valorTotal`      | string | ✅       | Total payment amount (including taxes) |
| `iva`             | string | ✅       | Tax amount (IVA)                       |
| `descripcionPago` | string | ✅       | Payment description                    |
| `idParametro`     | string | ✅       | Parameter ID for the payment           |
| `idCliente`       | string | ✅       | Client ID                              |
| `dispersion`      | array  | ✅       | Array of payment items                 |
| `paymentId`       | string | ✅       | Unique payment identifier              |

**Dispersion Item Fields:**

| Field          | Type   | Required | Description           |
| -------------- | ------ | -------- | --------------------- |
| `palabraClave` | string | ✅       | Payment type keyword  |
| `referencia`   | string | ✅       | Payment reference     |
| `valor`        | string | ✅       | Item amount           |
| `impuesto`     | string | ✅       | Item tax amount       |
| `descripcion`  | string | ✅       | Item description      |
| `liquidacion`  | string | ✅       | Liquidation reference |

**Valid Payment Keywords:**

- `RECAUDO_TRANSITO_BUCARAMANGA`
- `RECAUDO_TRANSITO_GIRON`
- `RECAUDO_TRANSITO_FLORIDABLANCA`
- `RECAUDO_TRANSITO_BARRANCABERMEJA`
- `RECAUDO_CONSORCIO_BARRANCABERMEJA`

**Response:**

```json
{
  "transactionId": "TXN123456789",
  "token": "transaction_token_here",
  "url": "http://pagossi.sycpruebas.com/SCITOTAL/checkout/TXN123456789",
  "paymentId": "dbf6ce01-ff6d-4d7b-b765-1ba306b545d8",
  "sciPaymentId": 987654321,
  "paymentReference": "REF001",
  "response": {
    "errorCount": 0,
    "description": []
  }
}
```

**Error Response:**

```json
{
  "response": {
    "errorCount": 1,
    "description": ["Invalid payment data"]
  },
  "url": ""
}
```

### 3. Search Vehicle Validity/Debt Endpoint

**Endpoint:** `POST /TotalApp/DeudaPlaca/127`

**Purpose:** Search for vehicle validity information and outstanding debts by license plate or DNI.

**URL:** `${NEXT_PUBLIC_TOTAL_SCI_API_URL}/TotalApp/DeudaPlaca/127`

**Headers:**

```http
Authorization: Bearer {authentication_token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "idCliente": "127",
  "placa": "ABC123"
}
```

**Request Fields:**

| Field       | Type   | Required | Description                      |
| ----------- | ------ | -------- | -------------------------------- |
| `idCliente` | string | ✅       | Client identifier (fixed: "127") |
| `placa`     | string | ✅       | Vehicle license plate or DNI     |

**Response:**

```json
{
  "informacionDepartamental": [
    {
      "placa": "ABC123",
      "declaracion": 2023,
      "vigencia": 2024,
      "codiMuniMatr": "68001",
      "codiDeptoMatr": "68",
      "muniMatr": "BUCARAMANGA",
      "deptoMatr": "SANTANDER",
      "avaluo": 50000000,
      "impto": 2500000,
      "sancion": 500000,
      "interes": 100000,
      "descuento": 0,
      "descSancion": 0,
      "descInteres": 0,
      "saldoPagar": 3100000,
      "sistema": 1,
      "total": 3100000,
      "codiMuniDest": "68001",
      "codiDeptoDest": "68",
      "muniDest": "BUCARAMANGA",
      "deptoDest": "SANTANDER",
      "valorMuni": 1500000,
      "valorDepto": 1600000,
      "fechaLim": "2024-12-31T00:00:00.000Z",
      "observacion": "Vehicle has outstanding taxes"
    }
  ],
  "informacionMunicipal": [
    {
      "vigencia": 2024,
      "numeLiqui": 12345,
      "codiFactu": "FAC001",
      "totalTransito": 800000,
      "totalConsorcio": 200000,
      "sistemaTransito": 1,
      "placa": "ABC123",
      "municipio": "BUCARAMANGA",
      "observacion": "Municipal transit fees pending"
    }
  ]
}
```

**Response Fields:**

**Departmental Information (`informacionDepartamental`):**

| Field           | Type   | Description                    |
| --------------- | ------ | ------------------------------ |
| `placa`         | string | Vehicle license plate          |
| `declaracion`   | number | Declaration year               |
| `vigencia`      | number | Validity year                  |
| `codiMuniMatr`  | string | Registration municipality code |
| `codiDeptoMatr` | string | Registration department code   |
| `muniMatr`      | string | Registration municipality name |
| `deptoMatr`     | string | Registration department name   |
| `avaluo`        | number | Vehicle appraised value        |
| `impto`         | number | Tax amount                     |
| `sancion`       | number | Penalty amount                 |
| `interes`       | number | Interest amount                |
| `descuento`     | number | Discount amount                |
| `descSancion`   | number | Penalty discount               |
| `descInteres`   | number | Interest discount              |
| `saldoPagar`    | number | Balance to pay                 |
| `sistema`       | number | System identifier              |
| `total`         | number | Total amount                   |
| `codiMuniDest`  | string | Destination municipality code  |
| `codiDeptoDest` | string | Destination department code    |
| `muniDest`      | string | Destination municipality name  |
| `deptoDest`     | string | Destination department name    |
| `valorMuni`     | number | Municipality value             |
| `valorDepto`    | number | Department value               |
| `fechaLim`      | Date   | Due date for payment           |
| `observacion`   | string | Additional observations        |

**Municipal Information (`informacionMunicipal`):**

| Field             | Type   | Description               |
| ----------------- | ------ | ------------------------- |
| `vigencia`        | number | Validity year             |
| `numeLiqui`       | number | Liquidation number        |
| `codiFactu`       | string | Invoice code              |
| `totalTransito`   | number | Total transit amount      |
| `totalConsorcio`  | number | Total consortium amount   |
| `sistemaTransito` | number | Transit system identifier |
| `placa`           | string | Vehicle license plate     |
| `municipio`       | string | Municipality name         |
| `observacion`     | string | Additional observations   |

**Error Response:**

```json
{
  "response": {
    "errorCount": 1,
    "description": ["Vehicle not found or invalid plate"]
  }
}
```

**Business Logic:**

- Returns both departmental and municipal debt information
- Includes tax calculations, penalties, and interest
- Provides due dates and payment balances
- Supports search by license plate or DNI
- Returns empty arrays if no information is found

---

## 🔧 Configuration

### Environment Variables

Add these variables to your `.env` file:

```bash
# SCI API Configuration
NEXT_PUBLIC_TOTAL_SCI_API_URL=http://pagossi.sycpruebas.com/SCITOTAL
UAPI=usr_total_fintrace
PAPI=PruebasTotal123



## 🔄 Integration Flow

## 📊 Response Codes

### Success Codes

- **200**: Request successful
- **201**: Transaction created successfully

### Error Codes

- **400**: Bad Request (invalid data)
- **401**: Unauthorized (invalid credentials)
- **403**: Forbidden (insufficient permissions)
- **500**: Internal Server Error

---
```
