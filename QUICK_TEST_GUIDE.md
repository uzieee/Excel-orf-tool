# Quick Test Guide - Function Execution

## 🚀 Test Your API Functions in Excel

### Current Setup Status: ✅

Your system already has:
- ✅ Function registered: `AHSAN_TEST2`
- ✅ API endpoint configured: `/api-gateway/api/v1/function-execute`
- ✅ Auto-recovery for `functions.json`
- ✅ Runtime function updates
- ✅ Full logging and debugging

---

## 📋 Step-by-Step Testing

### 1️⃣ Start Development Server

```bash
# Make sure previous servers are stopped
lsof -ti:3000,3001 | xargs kill -9 2>/dev/null

# Start fresh
npm run dev
```

**Expected output:**
```
✅ functions.json exists with 1 function(s)
🚀 Generating functions.json...
✅ Generated functions.json with 1 functions
🚀 Functions update API running on http://localhost:3001
<i> [webpack-dev-server] Project is running at:
<i> [webpack-dev-server] Loopback: https://localhost:3000/
```

### 2️⃣ Load Add-in in Excel

```bash
npm start
```

This will:
- ✅ Open Excel Desktop
- ✅ Load the add-in
- ✅ Show the taskpane

### 3️⃣ Login

1. Enter your credentials in the taskpane
2. Click "Authenticate"
3. Wait for "Dashboard" tab to load

**Console should show:**
```
[ORF FUNCTIONS] Loaded 1 functions with namespace: "ORF"
[ORF FUNCTIONS] ✅ Registered 1 dynamic functions
```

### 4️⃣ Use Function in Excel

Type in any cell:
```excel
=ORF.AHSAN_TEST2("test value")
```

Press **Enter**

### 5️⃣ Check Console (F12)

**Expected logs:**
```log
[ORF FUNCTIONS] Dynamic function AHSAN_TEST2 called with: ["test value"]
[ORF FUNCTIONS] ━━━━━━━━ FUNCTION EXECUTE PAYLOAD ━━━━━━━━
[ORF FUNCTIONS] Function Name: AHSAN.TEST2
[ORF FUNCTIONS] Function ID: 123
[ORF FUNCTIONS] Parameters: { param: "test value" }
[ORF FUNCTIONS] URL: https://your-api/api-gateway/api/v1/function-execute
[ORF FUNCTIONS] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[ORF FUNCTIONS] ━━━━━━━━ FUNCTION EXECUTE RESPONSE ━━━━━━━━
[ORF FUNCTIONS] Status: 200 OK
[ORF FUNCTIONS] Response: { "success": true, "data": { "result": "..." } }
[ORF FUNCTIONS] ✅ Function executed successfully. Result: ...
```

### 6️⃣ Verify Result

The Excel cell should now show your API's result! 🎉

---

## 🧪 Test Different Scenarios

### Test 1: Simple Function (No Parameters)
```excel
=ORF.HEALTH()
```
**Expected:** "healthy"

### Test 2: Function with Parameters
```excel
=ORF.AHSAN_TEST2("my value")
```
**Expected:** Your API's response

### Test 3: Function with Multiple Parameters
If your API has a function with multiple params:
```excel
=ORF.CALCULATE_PRICE("PROD123", 5, "DISCOUNT10")
```

### Test 4: Function with Cell References
```excel
=ORF.AHSAN_TEST2(A1)
```
Where A1 contains some text.

### Test 5: Function with Range
```excel
=ORF.PROCESS_LIST(A1:A10)
```

---

## 🐛 Debugging

### Problem: `#NAME?` Error

**Cause:** Function not found in Excel's autocomplete.

**Solutions:**
1. Check `functions.json` exists:
   ```bash
   cat src/functions/functions.json
   cat dist/functions.json
   ```

2. Reload Excel completely:
   - Close Excel
   - Kill background processes: `killall Excel` (Mac) or Task Manager (Windows)
   - Restart: `npm start`

3. Check if function appears in autocomplete:
   - Type `=ORF.` in a cell
   - You should see suggestions

### Problem: `#VALUE!` Error

**Cause:** Function is in `functions.json` but not registered at runtime.

**Solutions:**
1. Check console for registration errors
2. Verify you're logged in (Dashboard tab visible)
3. Check authentication status:
   ```javascript
   // In Excel console (F12)
   console.log(window.sessionStorage.getItem('orf_auth_token'))
   ```

### Problem: `#ERROR: Execution failed`

**Cause:** API call failed.

**Solutions:**
1. Check Network tab (F12) for failed requests
2. Verify API endpoint is correct:
   ```javascript
   // Check config
   console.log(config.endpoints.functionExecute)
   ```
3. Test API directly with cURL/Postman
4. Check API error message in console

### Problem: Function Returns Empty

**Cause:** API returned `null`, `undefined`, or empty string.

**Solutions:**
1. Check API response in console:
   ```log
   [ORF FUNCTIONS] Response: { ... }
   ```
2. Verify API returns `data.result` or `data.output`
3. Check if result is actually `null` or `""`

### Problem: Function Never Executes

**Cause:** Not authenticated or function map not loaded.

**Solutions:**
1. Login again via taskpane
2. Check console for errors
3. Verify function-list API is working:
   ```log
   [ORF FUNCTIONS] Loaded X functions
   ```

---

## 📊 Network Tab Debugging

Open **Network** tab in Excel console (F12):

### Expected Requests:

1. **On Login:**
   ```
   POST /auth-endpoint
   → Response: { token, endpoints, ... }
   ```

2. **On Dashboard Load:**
   ```
   POST /api-gateway/api/v1/function-list
   → Response: { data: { functions: [...] } }
   ```

3. **On Function Execution:**
   ```
   POST /api-gateway/api/v1/function-execute
   → Response: { data: { result: "..." } }
   ```

### Check Request Payload:

Click on the `/function-execute` request → **Payload** tab:
```json
{
  "company_id": "...",
  "endpoint_id": "...",
  "function_id": 123,
  "data": { "parameters": { ... } }
}
```

### Check Response:

Click on the `/function-execute` request → **Response** tab:
```json
{
  "success": true,
  "data": {
    "result": "Your result here"
  }
}
```

---

## 🔄 Runtime Function Updates

### Add New Functions Without Rebuild:

1. **Backend adds new function** (e.g., `NEW_FUNCTION`)
2. **Excel: Logout and Login again**
3. **Dashboard auto-updates** `functions.json`
4. **Reload Excel** (Right-click add-in → Reload)
5. **New function appears!** `=ORF.NEW_FUNCTION()`

**Console logs:**
```log
[DASHBOARD] ✨ Auto-generating functions.json with 2 functions
[API] ✅ Updated functions.json with 2 functions
[DASHBOARD] 🔄 2 functions loaded! To see them in Excel autocomplete, please reload the add-in
```

---

## 📈 Performance Testing

### Test Multiple Cells:

Create formulas in cells A1 to A100:
```excel
A1: =ORF.AHSAN_TEST2("value1")
A2: =ORF.AHSAN_TEST2("value2")
...
A100: =ORF.AHSAN_TEST2("value100")
```

**Current behavior:** Each cell makes 1 API call (100 calls total)

**Future optimization:** Bulk API can batch these into 1 call

---

## ✅ Success Checklist

After following this guide, you should have:

- [x] Dev server running on https://localhost:3000
- [x] Functions API running on http://localhost:3001
- [x] Excel add-in loaded
- [x] Successfully logged in
- [x] Functions visible in autocomplete (`=ORF.`)
- [x] Function execution working
- [x] Results appearing in cells
- [x] Console showing detailed logs
- [x] Network requests successful (200 OK)

---

## 🎯 Next Steps

1. **Add more functions** to your backend
2. **Test different parameter types**
3. **Implement bulk execution** for performance
4. **Add error handling** in your API
5. **Create function documentation** for end users

---

## 📞 Support

If you encounter issues:

1. Check console logs (F12)
2. Check network tab (F12)
3. Verify API responses match expected format
4. Review `FUNCTION_EXECUTION_FLOW.md` for detailed flow
5. Check `API_RESPONSE_EXAMPLES.md` for response formats

---

**Enjoy your dynamically loaded Excel functions! 🎉**



