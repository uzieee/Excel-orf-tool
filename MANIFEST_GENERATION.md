# 📋 Manifest.xml Generation Guide

## 🚀 Quick Commands

### **Generate manifest.xml for current environment**

```bash
npm run build
# OR
node scripts/build-manifest.js
```

**Output:** `dist/manifest.xml` with URLs from your `.env` file

---

## 📝 Step-by-Step Guide

### **1. For Local Development (Your Computer)**

```bash
# Check your current .env setting
cat .env | grep VITE_SERVER_URL
# Shows: VITE_SERVER_URL=https://192.168.100.41:3000

# Generate manifest
npm run build

# Result: dist/manifest.xml has https://192.168.100.41:3000
```

---

### **2. For Production Deployment (Live Server)**

#### **Option A: Edit .env and build**

```bash
# 1. Edit .env file
nano .env  # or any editor

# 2. Change VITE_SERVER_URL to your production server
VITE_SERVER_URL=https://your-production-domain.com

# 3. Build
npm run build

# 4. Upload dist/manifest.xml to Excel Online
# 5. Deploy dist/ folder to your server
```

#### **Option B: Temporary override (quick test)**

```bash
# Generate manifest with specific URL (doesn't change .env)
VITE_SERVER_URL=https://test-server.com node scripts/build-manifest.js

# Check result
cat dist/manifest.xml | grep "test-server.com"
```

---

### **3. For Multiple Environments**

Create separate `.env` files:

```bash
# Create environment files
cp .env.example .env.development
cp .env.example .env.staging
cp .env.example .env.production

# Edit each with appropriate server URLs
# .env.development → https://localhost:3000
# .env.staging     → https://staging.yourcompany.com
# .env.production  → https://yourcompany.com

# Switch environment and build
cp .env.production .env
npm run build
# Now dist/manifest.xml has production URLs
```

---

## 🔍 Verify Generated Manifest

```bash
# Check all URLs in generated manifest
grep "https://" dist/manifest.xml

# Count URLs (should be 11)
grep -c "https://" dist/manifest.xml

# Verify specific server
grep "192.168.100.41" dist/manifest.xml | wc -l
```

---

## ⚠️ Important Notes

### **Source vs Built Manifest**

| File                  | Purpose              | URLs                           | Commit to Git?      |
| --------------------- | -------------------- | ------------------------------ | ------------------- |
| `manifest.xml` (root) | Template             | `YOUR-SERVER-URL` placeholders | ✅ Yes              |
| `dist/manifest.xml`   | Built for deployment | Actual server URLs             | ❌ No (.gitignored) |

### **When to Regenerate**

Regenerate `dist/manifest.xml` when:

- ✅ You change server URL in `.env`
- ✅ Deploying to different environment
- ✅ Switching from local to production
- ✅ After `npm install` or major changes

---

## 🎯 Common Scenarios

### **Scenario 1: Testing locally**

```bash
# .env has: VITE_SERVER_URL=https://192.168.100.41:3000
npm run build
# Upload dist/manifest.xml to Excel Online
```

### **Scenario 2: Deploy to company server**

```bash
# Edit .env
VITE_SERVER_URL=https://company-server.com

npm run build
# Upload dist/manifest.xml to Excel Online
# Deploy dist/ folder to https://company-server.com
```

### **Scenario 3: Share with colleague**

```bash
# They clone your repo
git clone <repo>
cd project

# They create their .env
npm run setup
# Edit .env with their server URL

# They build
npm run build
# They get dist/manifest.xml with their URLs
```

---

## 🐛 Troubleshooting

### **Problem: manifest.xml has placeholders in dist/**

```bash
# Check .env exists
ls -la .env

# Check VITE_SERVER_URL is set
cat .env | grep VITE_SERVER_URL

# Rebuild
npm run build
```

### **Problem: manifest.xml has wrong URL**

```bash
# Fix .env
nano .env
# Update VITE_SERVER_URL

# Rebuild
npm run build

# Verify
grep "https://" dist/manifest.xml | head -3
```

### **Problem: Build script not running**

```bash
# Check script exists
ls scripts/build-manifest.js

# Run manually
node scripts/build-manifest.js

# Check output
ls -lh dist/manifest.xml
```

---

## 📦 Complete Deployment Workflow

```bash
# 1. Setup (first time only)
npm run setup

# 2. Configure
nano .env
# Set: VITE_SERVER_URL=https://your-server.com

# 3. Build
npm run build

# 4. Verify
ls -lh dist/manifest.xml
grep "your-server.com" dist/manifest.xml

# 5. Deploy
# - Upload dist/manifest.xml to Excel Online
# - Upload dist/ folder contents to web server

# 6. Test in Excel Online
```

---

## ✅ Quick Reference

| Command                             | What It Does                         |
| ----------------------------------- | ------------------------------------ |
| `npm run setup`                     | Copy .env.example to .env            |
| `npm run build`                     | Build everything + generate manifest |
| `node scripts/build-manifest.js`    | Only generate manifest               |
| `cat .env`                          | View current config                  |
| `ls dist/manifest.xml`              | Check if manifest exists             |
| `grep "https://" dist/manifest.xml` | Show all URLs                        |

---

**Need help? Check `DEPLOYMENT_GUIDE.md` for complete deployment instructions!**

