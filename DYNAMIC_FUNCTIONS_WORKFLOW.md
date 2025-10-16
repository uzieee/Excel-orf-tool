# Dynamic Functions Workflow

## Excel Limitation

**Excel Custom Functions autocomplete is STATIC** - functions must be declared in `functions.json` when the add-in loads. You CANNOT add functions dynamically to autocomplete at runtime.

## Current Solution

### What Works ✅

- Functions execute dynamically at runtime
- Dashboard shows all functions from API
- Functions registered dynamically can be called
- Function results are fetched from API

### What Doesn't Work ❌

- Excel autocomplete ONLY reads `functions.json` at load time
- New functions added at runtime won't appear in autocomplete
- This is Microsoft's limitation, not our bug

## Workflow Options

### Option 1: Manual Update (Current - Working)

When new functions are added to your API:

1. Edit `scripts/generate-functions-from-api.js`
2. Add function to `STATIC_FUNCTIONS` array:

```javascript
{
  description: "Your function description",
  id: "YOUR_FUNCTION_ID",  // No prefix, e.g., "CALCULATE_TAX"
  name: "ORF.YOUR_FUNCTION_ID",  // With ORF. prefix
  parameters: [
    {
      name: "param1",
      description: "First parameter",
      type: "string"  // or "number"
    }
  ],
  result: { type: "any" }
}
```

3. Run: `npm run build:dev`
4. Reload Excel add-in
5. Function appears in autocomplete

### Option 2: API-Driven (Needs Valid Credentials)

**Automatic function generation from API**

1. Add your working credentials to `.env`:

```bash
VITE_BUILD_COMPANY_ID=your-company-id
VITE_BUILD_LICENSE_KEY=your-license-key
```

2. Run: `npm run generate-functions`
   - Script authenticates with API
   - Fetches ALL available functions
   - Generates `functions.json` automatically

3. Run: `npm run dev`
   - Starts dev server
   - Load in Excel
   - All functions appear in autocomplete

**Note:** Currently getting 401 error - need valid credentials that work with API.

## Current Status

- ✅ `ORF.HEALTH` - Static health check
- ✅ `AHSAN.TEST2` → `ORF.AHSAN_TEST2` - Added to dashboard at runtime
- ❌ Autocomplete for runtime functions - **Excel limitation**

## Recommended Workflow

1. **During Development:**
   - Use manual update (Option 1)
   - Add functions to `STATIC_FUNCTIONS` as they're created
2. **For Production Builds:**
   - Use API-driven generation (Option 2)
   - Ensure valid credentials in `.env`
   - Run build with `npm run build`

## Excel Reload Required

After ANY `functions.json` update:

- Close Excel completely, OR
- Right-click add-in → Reload

Excel will then read the updated `functions.json` and show new functions in autocomplete.


