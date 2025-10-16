# System Overview - ORF Tool Excel Add-in

## 🎯 What This System Does

**ORF Tool** is a dynamic Excel Add-in that fetches custom functions from your API and makes them available in Excel as native formulas.

```
User types: =ORF.CALCULATE_PRICE("PROD123", 5)
           ↓
Excel → Frontend → Your API → Response
           ↓
Excel cell shows: 150.00
```

---

## 🏗️ Architecture

```mermaid
graph TD
    A[Excel Desktop] --> B[Taskpane UI]
    A --> C[Custom Functions Runtime]
    B --> D[Authentication Service]
    D --> E[Your Auth API]
    B --> F[Function Service]
    F --> G[Function List API]
    C --> H[Function Execute API]
    B --> I[Functions Update API Server]
    I --> J[functions.json file]
    J --> A
```

### Components:

1. **Taskpane (React UI)**
   - User authentication
   - Dashboard showing functions
   - License management
   - Settings

2. **Custom Functions Runtime (JavaScript)**
   - Registers functions from API
   - Executes functions when called from Excel
   - Handles authentication context
   - Manages function mapping

3. **Node.js API Server (Port 3001)**
   - Receives POST requests from taskpane
   - Writes `functions.json` to disk
   - Enables runtime function updates

4. **Webpack Dev Server (Port 3000)**
   - Serves the add-in files
   - Hot module reloading
   - SSL certificate for Office.js

---

## 📋 Complete User Flow

### 1. **User Opens Excel**
```bash
npm start
```
- Excel opens with add-in loaded
- Taskpane appears (login screen)
- Functions runtime initializes

### 2. **User Logs In**
```
User enters:
- Company ID
- License Key

Taskpane → POST /auth-endpoint
Response: { token, endpoints, ... }
```

### 3. **Dashboard Loads**
```
Taskpane → POST /api-gateway/api/v1/function-list
Response: { data: { functions: [...] } }

Dashboard displays:
- AHSAN_TEST2
- CALCULATE_PRICE
- ... (all your functions)
```

### 4. **functions.json Updated**
```
Taskpane → POST http://localhost:3001/update-functions
Body: Generated functions.json content

Node.js server writes to:
src/functions/functions.json

Webpack auto-copies to:
dist/functions.json
```

### 5. **User Reloads Excel**
```
Right-click add-in → Reload
OR
Close Excel → Reopen
```

### 6. **Functions Available in Autocomplete**
```excel
User types: =ORF.
Excel shows: AHSAN_TEST2, CALCULATE_PRICE, ...
```

### 7. **User Uses Function**
```excel
=ORF.AHSAN_TEST2("test")

Excel → CustomFunctions.associate handler
      → executeByName("AHSAN.TEST2", ["test"])
      → POST /api-gateway/api/v1/function-execute
      → Response: { data: { result: "..." } }
      → Excel cell shows result
```

---

## 🔐 Security & Authentication

### Token Storage:
```javascript
// In-memory only (never localStorage)
sessionStorage = {
  token: "...",
  companyId: "...",
  endpointId: "...",
  expiresAt: "...",
  endpoints: { ... }
}
```

### Token Flow:
1. **Login:** User → Auth API → Token stored in memory
2. **Bridge:** Taskpane sends auth to functions runtime via Office dialog
3. **Functions:** Use token for all API calls
4. **Expiry:** Auto-refresh before expiry (5 min buffer)
5. **Logout:** Clear memory, re-login required

---

## 📁 Key Files

### Configuration:
- `src/config/config.ts` - All settings, endpoints, timeouts
- `.env` - Environment variables (API URLs, credentials)

### Services:
- `src/services/authService.ts` - Authentication, token management
- `src/services/functionService.ts` - Function fetching, caching
- `src/services/apiClient.ts` - HTTP requests to your API
- `src/services/functionBridgeService.ts` - Taskpane ↔ Functions communication

### UI Components:
- `src/components/DashboardTab.tsx` - Function list, auto-update trigger
- `src/components/LicenseTab.tsx` - License management

### Functions:
- `src/functions/functions.js` - Core function runtime logic
- `src/functions/functions.json` - Excel function manifest (auto-generated)

### Build Scripts:
- `scripts/ensure-functions-json.js` - Create minimal functions.json if missing
- `scripts/generate-functions-from-api.js` - Fetch functions from API at build time
- `scripts/update-functions-api.js` - Node.js server for runtime updates
- `scripts/build-manifest.js` - Generate manifest.xml with correct URLs

### Webpack:
- `webpack.config.js` - Build configuration
- Entry points: `taskpane`, `functions`
- Output: `dist/`

---

## 🚀 Development Workflow

### Start Development:
```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your API URLs

# 3. Start dev server
npm run dev

# Expected output:
# ✅ functions.json exists with 1 function(s)
# ✅ Generated functions.json with 1 functions
# 🚀 Functions update API running on http://localhost:3001
# <i> [webpack-dev-server] Project is running at https://localhost:3000
```

### Load in Excel:
```bash
# Open Excel with add-in
npm start

# Stop Excel
npm stop

# Validate manifest
npm validate
```

### Build for Production:
```bash
# Production build
npm run build

# Output: dist/ folder
# Deploy dist/ to your hosting server
```

---

## 📊 API Integration

### Your Backend Must Provide:

#### 1. Authentication Endpoint:
```
POST /auth-endpoint
Body: { company_id, license_code }
Response: { token, endpoint_info, ... }
```

#### 2. Function List Endpoint:
```
POST /api-gateway/api/v1/function-list
Body: { company_id, endpoint_id, format: "excel-manifest" }
Response: { data: { functions: [...] } }
```

#### 3. Function Execute Endpoint:
```
POST /api-gateway/api/v1/function-execute
Body: { company_id, endpoint_id, function_id, data: { parameters } }
Response: { data: { result: "..." } }
```

#### 4. Optional: Add-in Configuration:
```
POST /api-gateway/api/v1/addin-configuration
Body: { company_id, endpoint_id }
Response: { data: { ... } }
```

**See:** `API_RESPONSE_EXAMPLES.md` for detailed formats

---

## 🔄 Dynamic Function Updates

### Build Time (Static):
```bash
npm run build
# Fetches functions from API
# Generates functions.json
# Bundles everything
```

### Runtime (Dynamic):
```
1. User logs in
2. Dashboard loads functions from API
3. Generates functions.json content
4. POST to localhost:3001/update-functions
5. Node.js server writes file
6. User reloads Excel
7. New functions appear in autocomplete ✅
```

### Auto-Recovery:
```bash
# If functions.json is deleted
npm run dev
# ✅ Auto-creates minimal functions.json

# OR
# User logs in → Dashboard auto-updates it
```

---

## 🧪 Testing

### Unit Tests (Not yet implemented):
```bash
npm test
```

### Manual Testing:
1. **Authentication:** Login via taskpane
2. **Function List:** Check dashboard loads functions
3. **Autocomplete:** Type `=ORF.` in Excel
4. **Execution:** Use function, check result
5. **Errors:** Test invalid params, API failures
6. **Logout:** Clear session, re-login

### Browser Console (F12):
```javascript
// Check authentication
console.log(window.sessionStorage.getItem('orf_auth_token'))

// Check endpoints
console.log(window.sessionStorage.getItem('orf_endpoints'))

// Check function map (in functions runtime)
console.log(sessionStorage.functionMap)
```

---

## 📈 Performance Considerations

### Current Implementation:
- Each Excel cell = 1 API call
- Token cached in memory
- Function list cached in memory
- No persistent storage

### Optimization Opportunities:
1. **Bulk Execution** - Batch multiple cells into 1 API call
2. **Function Caching** - Cache function results
3. **Streaming** - Use WebSockets for real-time updates
4. **Lazy Loading** - Load functions on-demand

**See:** `EXECUTE_BULK_IMPLEMENTATION.md` for bulk API guide

---

## 🐛 Troubleshooting

### Common Issues:

| Issue | File to Check | Solution |
|-------|---------------|----------|
| CORS error | `.env` | Check `VITE_API_ROOT_URL` |
| `#NAME?` | `functions.json` | Reload Excel |
| `#VALUE!` | Console (F12) | Check registration logs |
| `#ERROR: ...` | Network tab | Check API response |
| Login fails | `.env` | Check auth credentials |
| Functions empty | Network | Check function-list API |
| Can't write file | Port 3001 | Start `update-functions-api.js` |

### Debug Mode:
All services have extensive logging. Check console for:
```
[ORF FUNCTIONS] ...
[DASHBOARD] ...
[AUTH] ...
[API CLIENT] ...
```

---

## 📚 Documentation

### User Guides:
- **QUICK_TEST_GUIDE.md** - How to test functions in Excel
- **RECOVERY_GUIDE.md** - What if functions.json is deleted

### Developer Guides:
- **FUNCTION_EXECUTION_FLOW.md** - Complete execution flow
- **API_RESPONSE_EXAMPLES.md** - API response formats
- **EXECUTE_BULK_IMPLEMENTATION.md** - Bulk API guide

### Setup Guides:
- **README.md** - Main readme
- **CLIENT_SETUP_GUIDE.md** - Client installation
- **DEPLOYMENT_GUIDE.md** - Production deployment
- **DEV_WORKFLOW.md** - Development workflow

---

## 🎯 Key Features

✅ **Dynamic Function Loading** - No rebuild needed for new functions  
✅ **Secure Authentication** - JWT tokens, in-memory only  
✅ **Auto-Recovery** - functions.json auto-created if missing  
✅ **Runtime Updates** - Functions update without rebuild  
✅ **Detailed Logging** - Extensive console logs for debugging  
✅ **Error Handling** - Graceful degradation on failures  
✅ **Multi-language** - i18n support (EN, DE, FR, NL)  
✅ **Namespace Support** - All functions prefixed with `ORF.`  
✅ **Parameter Mapping** - Smart parameter handling  
✅ **Dynamic Endpoints** - API provides custom endpoint paths  

---

## 🚧 Future Enhancements

- [ ] Bulk execution for performance
- [ ] Function result caching
- [ ] Offline mode with cached results
- [ ] Real-time function updates (WebSocket)
- [ ] Function versioning
- [ ] A/B testing for functions
- [ ] Usage analytics
- [ ] Error reporting/monitoring
- [ ] Auto-retry failed calls
- [ ] Function dependencies

---

## 📞 Support & Maintenance

### Logs Location:
- **Browser Console:** F12 in Excel
- **Network Tab:** F12 → Network
- **Build Logs:** Terminal output

### Health Checks:
```excel
=ORF.HEALTH()
```
Should return: `"healthy"`

### Version Info:
Check `package.json` for current version.

---

**System Status:** ✅ Fully Operational

**Last Updated:** October 15, 2025

**Maintained By:** Your Team



