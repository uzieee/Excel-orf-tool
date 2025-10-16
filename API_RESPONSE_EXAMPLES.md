# API Response Examples - For Backend Team

## 📋 Function Execute Endpoint

### Endpoint:
```
POST /api-gateway/api/v1/function-execute
```

### Request Format (From Excel):

```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "function_id": 123,
  "data": {
    "parameters": {
      "param1": "value1",
      "param2": "value2"
    }
  },
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

### Response Format (Your API Should Return):

#### ✅ Success Response:

```json
{
  "success": true,
  "data": {
    "result": "Your calculated result here"
  }
}
```

**Alternative success format** (using `output` instead of `result`):
```json
{
  "success": true,
  "data": {
    "output": "Your calculated result here"
  }
}
```

> **Note:** The frontend checks both `data.data.result` and `data.data.output`

#### ❌ Error Response:

```json
{
  "success": false,
  "error": "Error message here",
  "message": "Detailed error description"
}
```

---

## 📋 Function List Endpoint

### Endpoint:
```
POST /api-gateway/api/v1/function-list
```

### Request Format:

```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "format": "excel-manifest"
}
```

### Response Format:

```json
{
  "success": true,
  "data": {
    "namespace": "ORF",
    "functions": [
      {
        "id": 123,
        "name": "AHSAN.TEST2",
        "description": "Test function that does something",
        "parameters": [
          {
            "name": "param1",
            "type": "string",
            "description": "First parameter",
            "optional": false
          },
          {
            "name": "param2",
            "type": "number",
            "description": "Second parameter",
            "optional": true
          }
        ],
        "options": {}
      },
      {
        "id": 124,
        "name": "CALCULATE.PRICE",
        "description": "Calculates product price",
        "parameters": [
          {
            "name": "product_id",
            "type": "string",
            "description": "Product ID",
            "optional": false
          },
          {
            "name": "quantity",
            "type": "number",
            "description": "Quantity",
            "optional": false
          }
        ],
        "options": {}
      }
    ]
  }
}
```

**Important Notes:**
- ✅ `id` is **required** for function execution
- ✅ `name` can contain dots (e.g., "AHSAN.TEST2")
- ✅ Frontend will sanitize names for Excel (AHSAN.TEST2 → AHSAN_TEST2)
- ✅ `namespace` is optional, defaults to "ORF"

---

## 📋 Bulk Execute Endpoint (Optional)

### Endpoint:
```
POST /api-gateway/api/v1/function-execute
```

### Request Format (Multiple Functions):

```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "executions": [
    {
      "function_id": 123,
      "data": {
        "parameters": {
          "param1": "value1"
        }
      },
      "cell_address": "A1"
    },
    {
      "function_id": 123,
      "data": {
        "parameters": {
          "param1": "value2"
        }
      },
      "cell_address": "A2"
    },
    {
      "function_id": 124,
      "data": {
        "parameters": {
          "product_id": "PROD123",
          "quantity": 5
        }
      },
      "cell_address": "B1"
    }
  ],
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

### Response Format (Bulk):

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "cell_address": "A1",
        "result": "Result for A1",
        "success": true
      },
      {
        "cell_address": "A2",
        "result": "Result for A2",
        "success": true
      },
      {
        "cell_address": "B1",
        "result": 150.00,
        "success": true
      }
    ]
  }
}
```

**Error in bulk response:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "cell_address": "A1",
        "result": "Result for A1",
        "success": true
      },
      {
        "cell_address": "A2",
        "error": "Calculation failed",
        "success": false
      }
    ]
  }
}
```

---

## 🎯 Real-World Example

### Example Function: Calculate Discount

**Function Definition (in function-list response):**
```json
{
  "id": 500,
  "name": "CALCULATE.DISCOUNT",
  "description": "Calculates discount based on customer tier",
  "parameters": [
    {
      "name": "customer_id",
      "type": "string",
      "description": "Customer ID",
      "optional": false
    },
    {
      "name": "original_price",
      "type": "number",
      "description": "Original price",
      "optional": false
    },
    {
      "name": "promo_code",
      "type": "string",
      "description": "Optional promo code",
      "optional": true
    }
  ]
}
```

**User types in Excel:**
```excel
=ORF.CALCULATE_DISCOUNT("CUST123", 100, "SUMMER2024")
```

**Request sent to your API:**
```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "function_id": 500,
  "data": {
    "parameters": {
      "customer_id": "CUST123",
      "original_price": 100,
      "promo_code": "SUMMER2024"
    }
  },
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

**Your API processes and returns:**
```json
{
  "success": true,
  "data": {
    "result": 85.00,
    "metadata": {
      "discount_applied": 15,
      "discount_reason": "Gold tier + Promo code"
    }
  }
}
```

**Excel cell shows:**
```
85.00
```

---

## 🔐 Authentication Headers

Every request includes:
```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

Make sure your backend validates the JWT token!

---

## 🐛 Error Scenarios to Handle

### 1. Invalid Function ID
**Request:**
```json
{
  "function_id": 999999
}
```

**Response:**
```json
{
  "success": false,
  "error": "Function not found",
  "message": "Function with ID 999999 does not exist for this company"
}
```

### 2. Missing Required Parameter
**Request:**
```json
{
  "function_id": 123,
  "data": {
    "parameters": {}  // Missing required params
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": "Invalid parameters",
  "message": "Required parameter 'param1' is missing"
}
```

### 3. Execution Timeout
**Response:**
```json
{
  "success": false,
  "error": "Execution timeout",
  "message": "Function execution exceeded maximum allowed time (30s)"
}
```

### 4. Business Logic Error
**Response:**
```json
{
  "success": false,
  "error": "Calculation error",
  "message": "Unable to calculate discount: Customer tier not found"
}
```

---

## 📊 Data Type Handling

### Supported Types:

| Excel Type | JSON Type | Example |
|------------|-----------|---------|
| Number | number | `123`, `45.67` |
| Text | string | `"Hello"`, `"PROD123"` |
| Boolean | boolean | `true`, `false` |
| Date | string (ISO) | `"2025-10-15T10:30:00.000Z"` |
| Array | array | `[1, 2, 3]` or `["a", "b"]` |
| Range | 2D array | `[[1], [2], [3]]` |
| Error | N/A | Frontend handles |

### Return Value Types:

Your API can return:
- ✅ **String**: `"Result text"`
- ✅ **Number**: `123.45`
- ✅ **Boolean**: `true` / `false`
- ✅ **Null/Undefined**: Shows as empty cell
- ✅ **Object**: Stringified in Excel
- ✅ **Array**: Shows as array in Excel

---

## 🚦 Response Status Codes

| Code | Meaning | Frontend Handling |
|------|---------|-------------------|
| 200 | Success | Extract result, show in cell |
| 400 | Bad Request | Show error message |
| 401 | Unauthorized | Trigger re-authentication |
| 403 | Forbidden | Show permission error |
| 404 | Not Found | Show function not found |
| 500 | Server Error | Show generic error |
| 504 | Timeout | Show timeout error |

---

## 📝 Testing Your API

### Using cURL:

```bash
curl -X POST \
  https://your-api-url/api-gateway/api/v1/function-execute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": "test-company",
    "endpoint_id": "test-endpoint",
    "function_id": 123,
    "data": {
      "parameters": {
        "param1": "test"
      }
    },
    "timestamp": "2025-10-15T10:30:00.000Z"
  }'
```

### Using Postman:

1. Create POST request to your execute endpoint
2. Add Bearer token in Authorization header
3. Set body to JSON with above format
4. Send and verify response format

---

## ✅ Backend Checklist

- [ ] `/function-list` returns all available functions
- [ ] Each function has a unique `id` (number)
- [ ] Each function has a `name` (string)
- [ ] Parameters are properly typed
- [ ] `/function-execute` accepts function_id
- [ ] `/function-execute` returns `data.result` or `data.output`
- [ ] Error responses have clear messages
- [ ] JWT tokens are validated
- [ ] Timeout is handled (max 30s)
- [ ] CORS is properly configured
- [ ] All endpoints use `/api-gateway/api/v1/` prefix

---

**Need Help?** Check the `FUNCTION_EXECUTION_FLOW.md` for frontend implementation details!



