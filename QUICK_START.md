# AutoTuner - Quick Start Guide

## 🚀 What You Have Now

✅ **Frontend**: Beautiful WRX parts showcase with 3D model
✅ **Backend**: Express API with Shopify integration ready
✅ **Database**: Redis storing all parts and configs
✅ **Status Dashboard**: Modal with traffic lights 🟢🟡🔴
✅ **Shopify CLI**: Installed and ready to authenticate stores

## 🔧 What You Need to Do

### 1. Get API Tokens from Stores (5 minutes each)

Email these 3 stores:

```
📧 Subimods        → support@subimods.com
📧 Grimmspeed      → contact@grimmspeed.com
📧 JDM Muscle USA  → support@jdmmuscleusa.com
```

**Email Template:**
```
Subject: AutoTuner Integration Request

Hi Team,

Building AutoTuner - a WRX build planner that showcases performance parts.
Can you create a Custom App in Shopify Admin with:
- read_products scope
- read_product_listings scope

Share the access token (starts with shpat_) when ready.

Thanks!
```

### 2. Add Token to AutoTuner (30 seconds per store)

**Option A: Via Browser**
1. Open http://localhost:8350
2. Click ⚙️ (settings) in bottom-right
3. Click "🛍️ SYNC SHOPIFY" button
4. Check `/api/auth/stores` to see configured stores

**Option B: Via Command Line**
```bash
curl -X POST http://localhost:8351/api/auth/configure \
  -H "Content-Type: application/json" \
  -d '{
    "storeName": "Subimods",
    "domain": "subimods-com.myshopify.com",
    "token": "shpat_your_token_here",
    "type": "admin"
  }'
```

### 3. Trigger Sync (1 click)

Click "🛍️ SYNC SHOPIFY" in the Status Modal.

**That's it!** Products from connected stores will appear automatically.

## 📞 Getting Help

### Endpoints Cheat Sheet

```bash
# View authenticated stores
curl http://localhost:8351/api/auth/stores

# Add a store token
curl -X POST http://localhost:8351/api/auth/configure \
  -H "Content-Type: application/json" \
  -d '{"storeName":"Name","domain":"store.myshopify.com","token":"shpat_..."}'

# View all store statuses
curl http://localhost:8351/api/stores/status

# Trigger sync
curl -X POST http://localhost:8351/api/sync/shopify

# Remove store
curl -X DELETE http://localhost:8351/api/auth/configure/StoreName
```

### URLs

```
Frontend App:     http://localhost:8350
Backend API:      http://localhost:8351/api
Status Modal:     Click ⚙️ in bottom-right
Logs:            tilt logs autotuner-backend
```

## 📚 Full Documentation

See:
- `SHOPIFY_INTEGRATION_COMPLETE.md` - Full technical guide
- `SHOPIFY_CLI_SETUP.md` - Detailed setup instructions
