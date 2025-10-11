# Manifest.xml Server URL - Complete Examples

## 🎯 Understanding the System

### Three Files Work Together:

```
1. manifest.xml (SOURCE)        → Template with placeholders
2. .env                         → Your configuration
3. dist/manifest.xml (BUILT)    → Generated for Excel
```

---

## 📝 Example 1: Your Local Development

### Your Setup:
```bash
# .env file:
VITE_SERVER_URL=https://192.168.100.41:3000
```

### Build Process:
```bash
$ npm run build

Output:
🔧 Building manifest.xml with server URL: https://192.168.100.41:3000
✅ manifest.xml updated successfully
```

### Result in dist/manifest.xml:
```xml
<IconUrl DefaultValue="https://192.168.100.41:3000/assets/icon-32.png"/>
<SourceLocation DefaultValue="https://192.168.100.41:3000/taskpane.html"/>
<AppDomain>https://192.168.100.41:3000</AppDomain>
<!-- ... 11 URLs total with 192.168.100.41:3000 -->
```

### You Upload:
- File: `dist/manifest.xml`
- To: Excel Online
- Result: Add-in loads from `https://192.168.100.41:3000`

---

## 📝 Example 2: Client on Azure

### Client's Setup:
```bash
# Their .env file:
VITE_SERVER_URL=https://mycompany.azurewebsites.net
```

### Client Builds:
```bash
$ npm run build

Output:
🔧 Building manifest.xml with server URL: https://mycompany.azurewebsites.net
✅ manifest.xml updated successfully
```

### Result in dist/manifest.xml:
```xml
<IconUrl DefaultValue="https://mycompany.azurewebsites.net/assets/icon-32.png"/>
<SourceLocation DefaultValue="https://mycompany.azurewebsites.net/taskpane.html"/>
<AppDomain>https://mycompany.azurewebsites.net</AppDomain>
<!-- ... 11 URLs total with mycompany.azurewebsites.net -->
```

### Client Deploys:
1. Upload `dist/` folder to Azure: `https://mycompany.azurewebsites.net`
2. Upload `dist/manifest.xml` to Excel Online
3. Add-in loads from Azure

---

## 📝 Example 3: Client on AWS CloudFront

### Client's Setup:
```bash
# Their .env file:
VITE_SERVER_URL=https://d1234abc567.cloudfront.net
```

### Result in dist/manifest.xml:
```xml
<IconUrl DefaultValue="https://d1234abc567.cloudfront.net/assets/icon-32.png"/>
<!-- All URLs use CloudFront domain -->
```

---

## 📝 Example 4: Client on Company Server

### Client's Setup:
```bash
# Their .env file:
VITE_SERVER_URL=https://excel-addin.company.com
```

### Result in dist/manifest.xml:
```xml
<IconUrl DefaultValue="https://excel-addin.company.com/assets/icon-32.png"/>
<!-- All URLs use company domain -->
```

---

## 🔄 How It Works (Visual):

```
SOURCE REPOSITORY:
─────────────────────────────────────────
manifest.xml
  <IconUrl DefaultValue="https://YOUR-SERVER-URL:3000/assets/icon-32.png"/>

.env.example
  VITE_SERVER_URL=https://YOUR-SERVER-URL:3000

─────────────────────────────────────────

YOUR LOCAL:
─────────────────────────────────────────
.env
  VITE_SERVER_URL=https://192.168.100.41:3000

$ npm run build
    ↓
dist/manifest.xml
  <IconUrl DefaultValue="https://192.168.100.41:3000/assets/icon-32.png"/>
─────────────────────────────────────────

CLIENT'S LOCAL:
─────────────────────────────────────────
.env
  VITE_SERVER_URL=https://client-server.com

$ npm run build
    ↓
dist/manifest.xml
  <IconUrl DefaultValue="https://client-server.com/assets/icon-32.png"/>
─────────────────────────────────────────
```

---

## ✅ Quick Verification

### Check Your Build:
```bash
# Build
npm run build

# Verify URLs
grep "192.168.100.41" dist/manifest.xml | wc -l
# Should output: 11

# See actual URLs
grep -o "https://192.168.100.41[^\"]*" dist/manifest.xml
```

### Check Client's Build:
```bash
# After client builds
grep "client-server.com" dist/manifest.xml | wc -l
# Should output: 11
```

---

## 🚀 Step-by-Step for Different Scenarios

### Scenario: Testing on Your Network
```bash
1. .env → VITE_SERVER_URL=https://192.168.100.41:3000
2. npm run build
3. npm run dev (runs server on 192.168.100.41:3000)
4. Upload dist/manifest.xml to Excel Online
5. Test add-in
```

### Scenario: Deploy to Production
```bash
1. .env → VITE_SERVER_URL=https://production-server.com
2. npm run build
3. Upload dist/ to https://production-server.com
4. Upload dist/manifest.xml to Excel Online
5. Add-in works from production server
```

### Scenario: Client Deploys to Their Server
```bash
Client does:
1. npm run setup (creates .env)
2. Edit .env → VITE_SERVER_URL=https://their-server.com
3. npm run build
4. Upload dist/ to their server
5. Upload dist/manifest.xml to Excel Online
6. Works with their server!
```

---

## 🎯 Key Points

1. **Source `manifest.xml`**
   - Has: `YOUR-SERVER-URL`
   - Purpose: Template
   - Commit: ✅ Yes

2. **Your `.env`**
   - Has: `https://192.168.100.41:3000`
   - Purpose: Your config
   - Commit: ❌ No (gitignored)

3. **Built `dist/manifest.xml`**
   - Has: Your actual URL
   - Purpose: Upload to Excel
   - Commit: ❌ No (gitignored)

4. **Client's `.env`**
   - Has: Their server URL
   - Purpose: Their config
   - Commit: ❌ No

5. **Client's `dist/manifest.xml`**
   - Has: Their actual URL
   - Purpose: Upload to Excel
   - Commit: ❌ No

---

## ✅ Summary

- ✅ Same codebase for everyone
- ✅ Each deployment has own URL
- ✅ Easy to change (edit .env, rebuild)
- ✅ Automatic during build
- ✅ No manual editing needed

---

**The magic is: Edit `.env`, run `npm run build`, done!**
