# ORF Tool - Excel Add-in

**Fully Dynamic Excel Custom Functions from Your API** 🚀

Automatically fetches and registers custom functions from your backend API. Users get full autocomplete and instant execution.

---

## ✨ Features

- ✅ **Fully Automated** - Functions auto-generated from API during build
- ✅ **Dynamic Execution** - All functions execute via your backend
- ✅ **Excel Autocomplete** - Users see all functions in formula bar
- ✅ **Secure** - Encrypted storage, HTTPS only, in-memory tokens
- ✅ **Multi-language** - EN, NL, DE, FR (easily extensible)
- ✅ **Production Ready** - Handles failures gracefully, full logging

---

## 🚀 Quick Start

### 1. Setup
```bash
npm install
cp .env.example .env
# Edit .env with your API URL
```

### 2. Build
```bash
npm run build:dev
```

### 3. Test
```bash
npm start
```

**That's it!** Functions are automatically fetched and included.

---

## 📖 Documentation

### 🎯 Start Here:
| Document | Description |
|----------|-------------|
| **`SYSTEM_OVERVIEW.md`** | 🏗️ Complete system architecture & flow |
| **`QUICK_TEST_GUIDE.md`** | ⚡ Test your functions in Excel (5 min) |

### 👨‍💻 For Developers:
| Document | Description |
|----------|-------------|
| **`FUNCTION_EXECUTION_FLOW.md`** | 🔄 How functions call your API |
| **`API_RESPONSE_EXAMPLES.md`** | 📋 API request/response formats |
| **`EXECUTE_BULK_IMPLEMENTATION.md`** | 🚀 Bulk API for performance |
| **`DEV_WORKFLOW.md`** | 💻 Development workflow |

### 🛠️ For Setup & Deployment:
| Document | Description |
|----------|-------------|
| **`CLIENT_SETUP_GUIDE.md`** | 📦 Client installation guide |
| **`DEPLOYMENT_GUIDE.md`** | 🌐 Production deployment |
| **`RECOVERY_GUIDE.md`** | 🔧 Auto-recovery system |

### 📚 Additional Resources:
| Document | Description |
|----------|-------------|
| **`DYNAMIC_FUNCTIONS_WORKFLOW.md`** | 🔄 Dynamic function loading |
| **`CORS_SETUP_GUIDE.md`** | 🔧 Backend CORS setup |

---

## 🎯 What You Get

### When User Types `=ORF.CALCULATE_PRICE("PROD123", 5)`:

```mermaid
graph LR
    A[Excel Cell] --> B[Your Function]
    B --> C[POST to Your API]
    C --> D[/function-execute endpoint]
    D --> E[Your Backend Logic]
    E --> F[Response: result]
    F --> G[Excel Shows: 150.00]
```

**Complete Flow:**
1. ✅ User types function in Excel
2. ✅ Function registered via CustomFunctions.associate
3. ✅ executeByName calls your `/function-execute` API
4. ✅ Sends: `{ function_id, parameters, company_id, ... }`
5. ✅ Your API processes and returns result
6. ✅ Result appears in Excel cell

**See:** `FUNCTION_EXECUTION_FLOW.md` for detailed flow

---

## 💡 Key Features

### 1. **Dynamic Functions** 🔄
- Functions loaded from API at **build time** and **runtime**
- No hardcoding needed
- Add functions in your backend → They appear in Excel

### 2. **Execute Endpoint** 🚀
- Every function call → POST to `/function-execute`
- Full parameter support
- Error handling with `#ERROR:` messages

### 3. **Bulk Execution** ⚡ (Optional)
- Batch multiple cells into 1 API call
- Up to 95% performance improvement
- See: `EXECUTE_BULK_IMPLEMENTATION.md`

### 4. **Auto-Recovery** 🔧
- `functions.json` auto-created if deleted
- Runtime updates without rebuild
- Self-healing system

### 5. **Security** 🔐
- JWT tokens, in-memory only
- HTTPS enforced
- No localStorage usage

---

## 🎯 How It Works

### Build Time:
1. Fetch functions from API
2. Generate `functions.json`
3. Build add-in with all functions

### Runtime:
1. User authenticates with license
2. Functions load in Excel
3. User types `=ORC_` → sees autocomplete
4. Function executes via your API

---

## 💻 Commands

```bash
npm run build:dev      # Development build
npm run build          # Production build
npm run generate-functions  # Generate functions only
npm start              # Run in Excel
npm run dev            # Dev server with hot reload
```

---

## 🔧 Configuration

### Environment Variables (.env):

```bash
# Required
VITE_API_ROOT_URL=https://your-api.com/functions/v1

# Optional - For build-time function generation
VITE_BUILD_COMPANY_ID=your-company-id
VITE_BUILD_LICENSE_KEY=your-license-key

# Optional - Development
VITE_LOGGING_ENABLED=true
VITE_LOGGING_LEVEL=debug
```

---

## 📦 Project Structure

```
ORF-TOOLS/
├── src/
│   ├── components/        # React UI components
│   ├── functions/         # Excel custom functions
│   ├── services/          # API, auth, i18n services
│   ├── utils/             # Encryption, storage, logging
│   ├── locales/           # Language files (en, nl, de, fr)
│   └── config/            # Centralized configuration
├── scripts/
│   └── generate-functions-from-api.js  # Auto-fetch functions
├── dist/                  # Build output
└── docs/                  # Documentation
```

---

## 🛡️ Security

- ✅ Web Crypto API (AES-GCM) for encrypted storage
- ✅ HTTPS only for all API calls
- ✅ Tokens stored in memory only (never localStorage)
- ✅ Auto token refresh before expiry
- ✅ No sensitive data in logs

---

## 🌍 Multi-Language Support

Supported languages:
- 🇬🇧 English (default)
- 🇳🇱 Dutch
- 🇩🇪 German
- 🇫🇷 French

Add more by creating files in `src/locales/`.

---

## 📋 Requirements

- Node.js 16+
- Microsoft Excel 2016+ or Microsoft 365
- Valid license key from your backend

---

## 🎉 Key Benefits

### For Developers:
- **Zero manual function management**
- **One command builds everything**
- **Always synced with backend**

### For Users:
- **All functions in autocomplete**
- **No configuration needed**
- **Instant execution**

---

## 🆘 Support

Check the documentation in `/docs` or:
1. See browser console (F12) for logs
2. Check Network tab for API calls
3. Verify backend CORS configuration

---

## 📄 License

MIT

---

## 🎯 Made With

- React + TypeScript
- Office.js
- FluentUI
- Webpack
