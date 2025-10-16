# Function Execution Flow - Complete Guide

## 🎯 How Excel Functions Call Your API

When you type `=ORF.AHSAN_TEST2()` in Excel, here's what happens:

```mermaid
graph TD
    A[User types =ORF.AHSAN_TEST2 in Excel] --> B[Excel calls registered function]
    B --> C[CustomFunctions.associate handler]
    C --> D[executeByName function]
    D --> E[Lookup function in sessionStorage.functionMap]
    E --> F{Function found?}
    F -->|Yes| G[Get function_id and originalName]
    F -->|No| H[Use function_name fallback]
    G --> I[Build API request payload]
    H --> I
    I --> J[POST to /api-gateway/api/v1/function-execute]
    J --> K{API Response}
    K -->|Success| L[Extract data.data.result]
    K -->|Error| M[Return error message]
    L --> N[Return value to Excel cell]
    M --> N
```

---

## 📝 Complete Flow Step-by-Step

### 1. **User Enters Function**
```excel
=ORF.AHSAN_TEST2("param1", "param2")
```

### 2. **Excel Triggers JavaScript**
Excel calls the function registered via `CustomFunctions.associate`:

```javascript
// From functions.js line 529
CustomFunctions.associate(functionId, async function () {
  const args = Array.prototype.slice.call(arguments);
  logger.info(`Dynamic function ${functionId} called with:`, args);
  return await executeByName(apiName, args);
});
```

### 3. **Execute Function Called**
```javascript
// From functions.js line 355
async function executeByName(name, args) {
  const auth = await getAuthContext();
  const map = await fetchFunctionListMap(auth);
  const entry = map[key];
  
  // Build API request...
}
```

### 4. **API Request Built**

#### Request Payload:
```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "function_id": 123,           // From function map
  "data": {
    "parameters": {
      "param1": "value1",
      "param2": "value2"
    }
  },
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

#### Request Headers:
```javascript
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGc..."
}
```

#### Endpoint Used:
```
POST https://your-api-url/api-gateway/api/v1/function-execute
```

### 5. **API Call Made**
```javascript
// From functions.js line 444
const res = await fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${auth.token}`,
  },
  body: JSON.stringify(body),
  signal: controller.signal,
});
```

### 6. **Response Parsed**

#### Expected API Response Format:
```json
{
  "success": true,
  "data": {
    "result": "Your result value here",
    // OR
    "output": "Alternative result field"
  }
}
```

#### Response Processing:
```javascript
// From functions.js line 491
const out = data && data.data && (data.data.result ?? data.data.output);
return out !== undefined ? out : "";
```

### 7. **Value Returned to Excel**
The result is displayed in the Excel cell!

---

## 🔧 API Endpoint Configuration

### Current Configuration:

**File:** `src/config/config.ts`
```typescript
endpoints: {
  functionExecute: getEnv(
    "VITE_FUNCTION_EXECUTE_ENDPOINT",
    "/api-gateway/api/v1/function-execute"  // ✅ Correct format
  ),
}
```

### Dynamic Endpoint Override:

If your auth endpoint returns custom paths:
```json
{
  "endpoint_info": {
    "function_execute": "/custom/path/to/execute"
  }
}
```

The system will use that instead! ✅

---

## 📊 Execute Bulk API (For Multiple Cells)

The system also supports bulk execution for better performance:

### Single Execution (Current):
```javascript
=ORF.AHSAN_TEST2()  // 1 API call
=ORF.AHSAN_TEST2()  // 1 API call
=ORF.AHSAN_TEST2()  // 1 API call
// Total: 3 API calls
```

### Bulk Execution (Available):
```javascript
// File: src/services/apiClient.ts line 176
async executeBulk(
  companyId: string,
  endpointId: string,
  bearerToken: string,
  executions: Array<{
    functionId: number;
    parameters: Record<string, any>;
    cellAddress?: string;
  }>,
  functionExecuteEndpoint?: string
): Promise<BulkFunctionExecuteResponse>
```

#### Bulk Request Format:
```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "executions": [
    {
      "function_id": 123,
      "data": { "parameters": { "x": 1 } },
      "cell_address": "A1"
    },
    {
      "function_id": 123,
      "data": { "parameters": { "x": 2 } },
      "cell_address": "A2"
    },
    {
      "function_id": 123,
      "data": { "parameters": { "x": 3 } },
      "cell_address": "A3"
    }
  ],
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

**Note:** Bulk execution is currently available in the API client but not yet implemented in the Excel function runtime. This would be a performance optimization for future use.

---

## 🧪 Testing Your Functions

### Test in Excel:

1. **Open Excel with your add-in loaded**
2. **Login via the taskpane**
3. **Type a function:**
   ```excel
   =ORF.AHSAN_TEST2("test", 123)
   ```
4. **Press Enter**
5. **Check the result!**

### Expected Console Output:

```log
[ORF FUNCTIONS] Dynamic function AHSAN_TEST2 called with: ["test", 123]
[ORF FUNCTIONS] ━━━━━━━━ FUNCTION EXECUTE PAYLOAD ━━━━━━━━
[ORF FUNCTIONS] Function Name: AHSAN.TEST2
[ORF FUNCTIONS] Function ID: 123
[ORF FUNCTIONS] Parameters: { param1: "test", param2: 123 }
[ORF FUNCTIONS] Full Payload: {
  "company_id": "...",
  "endpoint_id": "...",
  "function_id": 123,
  "data": { "parameters": { "param1": "test", "param2": 123 } },
  "timestamp": "..."
}
[ORF FUNCTIONS] URL: https://.../function-execute
[ORF FUNCTIONS] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[ORF FUNCTIONS] ━━━━━━━━ FUNCTION EXECUTE RESPONSE ━━━━━━━━
[ORF FUNCTIONS] Status: 200 OK
[ORF FUNCTIONS] Response: {
  "success": true,
  "data": { "result": "Your result!" }
}
[ORF FUNCTIONS] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[ORF FUNCTIONS] ✅ Function executed successfully. Result: Your result!
```

---

## 🐛 Debugging Function Execution

### Check if function is registered:
Open Excel Developer Console (F12):
```javascript
// Check function map
console.log(Object.keys(CustomFunctions._functionMap || {}));
```

### Common Issues:

| Issue | Cause | Solution |
|-------|-------|----------|
| `#NAME?` | Function not in `functions.json` | Reload Excel after updating `functions.json` |
| `#VALUE!` | Function not registered at runtime | Check console for registration logs |
| `#ERROR: ...` | API call failed | Check network tab and console logs |
| Empty result | API returned null/undefined | Check API response format |
| `function_id` error | Function ID missing from map | Check function-list API response |

### Enable Detailed Logging:

The `functions.js` file already has extensive logging. Open Developer Tools (F12) and check the Console tab to see:

- ✅ Function registration logs
- ✅ Function execution payloads
- ✅ API request/response details
- ✅ Error messages with context

---

## 📋 Parameter Handling

### Positional Parameters:
```excel
=ORF.AHSAN_TEST2("value1", "value2", 123)
```
Converted to:
```json
{
  "parameters": {
    "param1": "value1",
    "param2": "value2",
    "param3": 123
  }
}
```

### Named Parameters (Object):
```excel
=ORF.AHSAN_TEST2({"name":"John", "age":30})
```
Converted to:
```json
{
  "parameters": {
    "name": "John",
    "age": 30
  }
}
```

### Cell References:
```excel
=ORF.AHSAN_TEST2(A1, B1, C1)
```
Excel automatically resolves cell values before passing to function.

### Ranges (Arrays):
```excel
=ORF.AHSAN_TEST2(A1:A10)
```
Excel passes as a 2D array: `[[val1], [val2], ...]`

---

## 🚀 Performance Tips

1. **Caching**: Functions are cached in memory (sessionStorage.functionMap)
2. **Authentication**: Token is reused for all function calls
3. **Timeout**: 30 seconds default (configurable in config.ts)
4. **Error Handling**: Automatic retry not implemented (returns error to Excel)
5. **Bulk Operations**: Consider implementing bulk API for heavy workloads

---

## ✅ Verification Checklist

- [x] Function appears in Excel autocomplete (`=ORF.`)
- [x] Function executes without `#VALUE!` error
- [x] Console shows execution logs
- [x] Network tab shows POST to `/function-execute`
- [x] API returns success response
- [x] Result appears in Excel cell
- [x] Error messages are clear and helpful

---

## 🔗 Related Files

- **Function Runtime**: `src/functions/functions.js`
- **API Client**: `src/services/apiClient.ts`
- **Config**: `src/config/config.ts`
- **Functions Manifest**: `src/functions/functions.json`
- **Type Definitions**: `src/types/api.types.ts`

---

**TL;DR:** Your Excel functions already call your API perfectly! Type `=ORF.FUNCTION_NAME()` → Excel calls API → Result appears in cell. ✨



