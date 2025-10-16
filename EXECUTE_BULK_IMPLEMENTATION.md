# Execute Bulk Implementation Guide

## 🚀 Bulk Function Execution for Better Performance

Currently, each Excel cell makes a **separate API call**. For large spreadsheets, this can be slow.

The **executeBulk** API allows batching multiple function calls into a single request.

---

## 📊 Current vs Bulk Execution

### Current (Individual Calls):
```excel
A1: =ORF.CALCULATE(10)    → API Call 1
A2: =ORF.CALCULATE(20)    → API Call 2
A3: =ORF.CALCULATE(30)    → API Call 3
...
A100: =ORF.CALCULATE(...)  → API Call 100
```
**Total:** 100 API calls

### With Bulk:
```excel
A1: =ORF.CALCULATE(10)    ┐
A2: =ORF.CALCULATE(20)    │
A3: =ORF.CALCULATE(30)    ├→ Single Bulk API Call
...                       │
A100: =ORF.CALCULATE(...)  ┘
```
**Total:** 1 API call (or batched into chunks of 50)

---

## 🔧 Implementation Steps

### 1. Backend: Implement Bulk Endpoint

Your API should handle bulk requests:

**Endpoint:** `POST /api-gateway/api/v1/function-execute`

**Request:**
```json
{
  "company_id": "your-company-id",
  "endpoint_id": "your-endpoint-id",
  "executions": [
    {
      "function_id": 123,
      "data": { "parameters": { "value": 10 } },
      "cell_address": "A1"
    },
    {
      "function_id": 123,
      "data": { "parameters": { "value": 20 } },
      "cell_address": "A2"
    },
    {
      "function_id": 124,
      "data": { "parameters": { "x": 30, "y": 40 } },
      "cell_address": "B1"
    }
  ],
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "cell_address": "A1",
        "result": 100,
        "success": true
      },
      {
        "cell_address": "A2",
        "result": 200,
        "success": true
      },
      {
        "cell_address": "B1",
        "result": 1200,
        "success": true
      }
    ]
  }
}
```

### 2. Frontend: Add Batch Queue

Modify `src/functions/functions.js` to batch requests:

```javascript
// Add queue for batching
const executionQueue = {
  pending: [],
  timer: null,
  batchSize: 50,
  batchDelayMs: 100,
};

// Modified executeByName to use queue
async function executeByName(name, args, invocation) {
  // Get cell address from Excel invocation
  const cellAddress = invocation?.address || null;
  
  // Add to queue
  return new Promise((resolve, reject) => {
    executionQueue.pending.push({
      name,
      args,
      cellAddress,
      resolve,
      reject,
    });
    
    // Schedule batch execution
    scheduleB

atch();
  });
}

// Batch scheduler
function scheduleBatch() {
  if (executionQueue.timer) {
    clearTimeout(executionQueue.timer);
  }
  
  executionQueue.timer = setTimeout(() => {
    processBatch();
  }, executionQueue.batchDelayMs);
}

// Process batch
async function processBatch() {
  if (executionQueue.pending.length === 0) return;
  
  const batch = executionQueue.pending.splice(0, executionQueue.batchSize);
  
  try {
    const auth = await getAuthContext();
    const map = await fetchFunctionListMap(auth);
    
    // Build bulk request
    const executions = batch.map(item => {
      const entry = map[item.name.toUpperCase()];
      const parameters = buildParameters(item.args, entry);
      
      return {
        function_id: entry?.id,
        data: { parameters },
        cell_address: item.cellAddress,
      };
    });
    
    // Call bulk API
    const endpoint = sessionStorage.endpoints.functionExecute || config.endpoints.functionExecute;
    const url = `${config.apiRootUrl}${endpoint}`;
    
    const body = {
      company_id: auth.companyId,
      endpoint_id: auth.endpointId,
      executions,
      timestamp: new Date().toISOString(),
    };
    
    logger.info(`🚀 Executing bulk batch: ${executions.length} functions`);
    
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify(body),
    });
    
    const data = await res.json();
    
    if (!res.ok) {
      throw new Error(data?.message || 'Bulk execution failed');
    }
    
    // Resolve individual promises
    const results = data.data.results || [];
    batch.forEach((item, index) => {
      const result = results[index];
      if (result.success) {
        item.resolve(result.result);
      } else {
        item.reject(new Error(result.error || 'Execution failed'));
      }
    });
    
  } catch (error) {
    // Reject all in batch
    batch.forEach(item => {
      item.reject(error);
    });
  }
}

// Helper: Build parameters
function buildParameters(args, entry) {
  if (args.length === 1 && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    return args[0];
  }
  
  if (entry?.params) {
    const obj = {};
    entry.params.forEach((param, i) => {
      if (i < args.length) {
        obj[param.name] = args[i];
      }
    });
    return obj;
  }
  
  const obj = {};
  args.forEach((arg, i) => {
    obj[`param${i + 1}`] = arg;
  });
  return obj;
}
```

### 3. Update Function Registration

Modify `CustomFunctions.associate` to pass invocation context:

```javascript
CustomFunctions.associate(functionId, async function (invocation) {
  try {
    const args = Array.prototype.slice.call(arguments, 1); // Skip invocation
    return await executeByName(apiName, args, invocation);
  } catch (e) {
    return `#ERROR: ${e.message}`;
  }
});
```

### 4. Update functions.json

Add `"requiresAddress": true` to functions that support batching:

```json
{
  "id": "CALCULATE",
  "name": "CALCULATE",
  "parameters": [...],
  "options": {
    "requiresAddress": true,
    "sync": false,
    "cancelable": true
  }
}
```

---

## 🧪 Testing Bulk Execution

### Test Scenario:

1. **Create 50 cells with formulas:**
   ```excel
   A1: =ORF.CALCULATE(1)
   A2: =ORF.CALCULATE(2)
   ...
   A50: =ORF.CALCULATE(50)
   ```

2. **Press Ctrl+Enter to recalculate all**

3. **Check console:**
   ```log
   [ORF FUNCTIONS] 🚀 Executing bulk batch: 50 functions
   ```

4. **Check network tab:**
   - Before: 50 separate POST requests
   - After: 1 bulk POST request

### Performance Gains:

| Cells | Individual Calls | Bulk Call | Time Saved |
|-------|------------------|-----------|------------|
| 10    | 10 × 200ms = 2s  | 1 × 300ms | 85% faster |
| 50    | 50 × 200ms = 10s | 1 × 500ms | 95% faster |
| 100   | 100 × 200ms = 20s| 2 × 600ms | 94% faster |

---

## ⚙️ Configuration Options

Add to `src/config/config.ts`:

```typescript
// Bulk execution settings
bulkExecution: {
  enabled: getEnv("VITE_BULK_EXECUTION_ENABLED", "true") === "true",
  batchSize: parseInt(getEnv("VITE_BULK_BATCH_SIZE", "50"), 10),
  batchDelayMs: parseInt(getEnv("VITE_BULK_DELAY_MS", "100"), 10),
},
```

Add to `.env`:

```env
# Bulk execution
VITE_BULK_EXECUTION_ENABLED=true
VITE_BULK_BATCH_SIZE=50
VITE_BULK_DELAY_MS=100
```

---

## 🚨 Error Handling

### Partial Failures:

If some functions succeed and others fail:

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "cell_address": "A1",
        "result": 100,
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

Each cell shows either the result or `#ERROR: ...`

### Complete Failure:

If the entire bulk request fails:

```json
{
  "success": false,
  "error": "Bulk execution failed",
  "message": "Database connection lost"
}
```

All cells in the batch show `#ERROR: Bulk execution failed`

---

## 📋 Backend Implementation Example (Node.js)

```javascript
app.post('/api-gateway/api/v1/function-execute', async (req, res) => {
  const { company_id, endpoint_id, executions, timestamp } = req.body;
  
  // Check if it's a bulk request
  if (executions && Array.isArray(executions)) {
    // Bulk execution
    const results = await Promise.allSettled(
      executions.map(async (exec) => {
        try {
          const result = await executeSingleFunction(
            company_id,
            endpoint_id,
            exec.function_id,
            exec.data.parameters
          );
          
          return {
            cell_address: exec.cell_address,
            result,
            success: true,
          };
        } catch (error) {
          return {
            cell_address: exec.cell_address,
            error: error.message,
            success: false,
          };
        }
      })
    );
    
    return res.json({
      success: true,
      data: {
        results: results.map(r => r.value || r.reason),
      },
    });
  } else {
    // Single execution (existing logic)
    const result = await executeSingleFunction(
      company_id,
      endpoint_id,
      req.body.function_id,
      req.body.data.parameters
    );
    
    return res.json({
      success: true,
      data: { result },
    });
  }
});
```

---

## ✅ Implementation Checklist

### Backend:
- [ ] Modify `/function-execute` to accept `executions` array
- [ ] Process each execution in parallel
- [ ] Return array of results with `cell_address`
- [ ] Handle partial failures gracefully
- [ ] Test with 10, 50, 100 executions

### Frontend:
- [ ] Add execution queue to `functions.js`
- [ ] Implement batch scheduler
- [ ] Update `executeByName` to use queue
- [ ] Update `CustomFunctions.associate` to pass invocation
- [ ] Add `requiresAddress: true` to functions
- [ ] Add config options for batch size/delay
- [ ] Test batch execution
- [ ] Measure performance improvements

### Testing:
- [ ] Single function still works
- [ ] Bulk execution (10 cells) works
- [ ] Bulk execution (50 cells) works
- [ ] Partial failures handled correctly
- [ ] Complete failure handled correctly
- [ ] Performance improved significantly

---

## 🎯 When to Use Bulk Execution

**Use bulk when:**
- ✅ User has many cells with same/similar functions
- ✅ Functions are lightweight (< 1s execution time)
- ✅ Network latency is significant
- ✅ User wants better performance

**Don't use bulk when:**
- ❌ Functions are heavy (> 5s execution time)
- ❌ Functions have side effects (write to database)
- ❌ Each function needs real-time individual feedback
- ❌ Backend doesn't support parallel execution

---

**Note:** Bulk execution is **optional**. The current individual execution works perfectly fine. Implement bulk only if performance becomes an issue with large spreadsheets.



