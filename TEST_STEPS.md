# 🧪 TEST KARO - Step by Step

## 1️⃣ Restart Everything:

```bash
# Terminal 1 mein:
lsof -ti:3000,3001 | xargs kill -9 2>/dev/null
npm run dev
```

Expected output:
```
✅ functions.json exists with 1 function(s)
�� Functions update API running on http://localhost:3001
<i> [webpack-dev-server] Project is running at https://localhost:3000
```

## 2️⃣ Open Excel:

```bash
# Terminal 2 mein:
npm start
```

Excel should open with add-in loaded

## 3️⃣ Login:

1. Open taskpane (should be visible)
2. Enter Company ID + License Key
3. Click Login
4. Wait for Dashboard tab to appear

## 4️⃣ Wait 6 Seconds:

IMPORTANT: Ab 6 seconds wait karo!

Console mein yeh logs dikhne chahiye:
```
[ORF FUNCTIONS] 🔥 FORCE RETRY: Attempting registration again after 3 seconds...
[ORF FUNCTIONS] ✅ Registered 1 dynamic functions
```

## 5️⃣ Use Function:

Type in cell: =ORF.AHSAN_TEST2("hello")

Expected:
- Console: [ORF FUNCTIONS] Dynamic function AHSAN_TEST2 called with: ["hello"]
- Console: POST /function-execute
- Cell: Shows result (or error from API)

## 6️⃣ If Still #VALUE!:

Console mein dekho:
```
[ORF FUNCTIONS] 🔍 Getting auth context...
[ORF FUNCTIONS] ❌ Auth context missing!
```

Agar yeh dikha → Auth bridge totally fail hai

---

## 🔥 CONSOLE LOGS SHARE KARO:

Agar ab bhi #VALUE! aa rahi hai, toh:

1. F12 press karo
2. Console tab kholo  
3. Sab logs copy karo
4. Share karo

Console mein exactly yeh dikhna chahiye:
```
[ORF FUNCTIONS] Office.js ready in custom functions runtime
[ORF FUNCTIONS] Attempting to register dynamic functions...
[ORF FUNCTIONS] 🔥 FORCE RETRY: Attempting registration again after 3 seconds...
[ORF FUNCTIONS] 🔍 Getting auth context...
[ORF FUNCTIONS] ✅ Auth context valid
[ORF FUNCTIONS] Starting to register functions. Map has 1 entries
[ORF FUNCTIONS] ✓ Registered: AHSAN_TEST2 → API: AHSAN.TEST2
[ORF FUNCTIONS] ✅ Registered 1 dynamic functions
```

Agar yeh sab dikha → Function register ho gaya ✅
Agar "Auth context missing" dikha → Login issue hai ❌

---

Test karo aur batao kya hua! 🚀
