# 🔧 Backend Fix Required

## Issue:

Function-list API response mein `id` field missing hai.

## Current Response (Wrong):
```json
{
  "success": true,
  "data": {
    "functions": [
      {
        "name": "AHSAN.TEST2",
        "description": "This function will is for your test",
        "parameters": [...],
        "result": { "type": "any" },
        "options": { ... }
        // ❌ Missing "id" field!
      }
    ]
  }
}
```

## Required Response (Correct):
```json
{
  "success": true,
  "data": {
    "functions": [
      {
        "id": 10,  // ✅ ADD THIS NUMERIC ID!
        "name": "AHSAN.TEST2",
        "description": "This function will is for your test",
        "parameters": [...],
        "result": { "type": "any" },
        "options": { ... }
      }
    ]
  }
}
```

## Why Needed?

Function execute endpoint expects:
```json
{
  "function_id": 10  // Numeric ID required
}
```

## Postman Example Shows:

In your Postman collection, `testyear` function uses:
```json
{
  "function_id": 10,
  "data": { "parameters": { "year": 2027 } }
}
```

## Solution Options:

### Option 1: Add `id` in function-list response ✅ RECOMMENDED
Backend team should add numeric `id` field for each function.

### Option 2: Accept `function_name` in execute endpoint
Modify execute endpoint to accept:
```json
{
  "function_name": "AHSAN.TEST2",  // Alternative to function_id
  "data": { ... }
}
```

## Current Workaround:

Frontend is now sending `function_name` instead of `function_id`.

If backend accepts this → No backend change needed! ✅
If backend rejects this → Need to add `id` in function-list ❌

## Testing:

1. Check if execute endpoint accepts `function_name`
2. If yes → No backend fix needed
3. If no → Add `id` field in function-list response

---

**Contact backend team to:**
- Add `id` field in function-list API
- OR make execute endpoint accept `function_name`



