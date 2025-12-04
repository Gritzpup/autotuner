# Shopify OAuth Setup - AutoTuner

## ✅ What's Working

You now have Shopify API credentials that allow automatic OAuth authentication with any Shopify store!

**Credentials Configured:**
- Client ID: `6959784eafac4f76ecb0a0d526700a5e`
- Client Secret: Stored securely in `.env.shopify`
- Status: ✅ ACTIVE

## 🔄 How OAuth Flow Works

```
1. User wants to connect a Shopify store
2. AutoTuner generates an authorization URL
3. Store owner visits URL and grants permission
4. OAuth redirects back with authorization code
5. AutoTuner exchanges code for access token
6. Token is stored securely
7. AutoTuner fetches products using token
```

## 🚀 Quick Start

### Step 1: Get Store Domain

For each store you want to connect, you need the store's domain:
- Subimods: `subimods.myshopify.com`
- Grimmspeed: `grimmspeed.myshopify.com`
- JDM Muscle USA: `jdmmuscleusa.myshopify.com`

### Step 2: Generate Authorization URL

```bash
curl -X POST http://localhost:8351/api/oauth/authorize \
  -H "Content-Type: application/json" \
  -d '{"storeDomain": "subimods.myshopify.com"}'
```

Response:
```json
{
  "authorizationUrl": "https://subimods.myshopify.com/admin/oauth/authorize?client_id=...",
  "state": "abc123xyz..."
}
```

### Step 3: Visit Authorization URL

The authorization URL opens Shopify's permission dialog where:
- Store owner logs in with their Shopify account
- Grants permission to read products
- Gets redirected back with an authorization code

### Step 4: Exchange Code for Token

After redirect, the authorization code is exchanged:

```bash
curl -X POST http://localhost:8351/api/oauth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "storeDomain": "subimods.myshopify.com",
    "code": "AUTH_CODE_FROM_REDIRECT",
    "storeName": "Subimods"
  }'
```

Response:
```json
{
  "status": "success",
  "message": "Store authenticated successfully",
  "store": {
    "storeName": "Subimods",
    "domain": "subimods.myshopify.com",
    "accessToken": "shpat_...",
    "expiresAt": "2025-12-05T03:30:00.000Z"
  }
}
```

### Step 5: Trigger Sync

Once authenticated, click "🛍️ SYNC SHOPIFY" in the Status Modal to fetch products!

## 📊 Available Endpoints

### Check OAuth Status
```bash
GET /api/oauth/status
# Returns: { valid: true, clientId: "...", message: "..." }
```

### Generate Authorization URL
```bash
POST /api/oauth/authorize
Body: { "storeDomain": "store.myshopify.com" }
# Returns: { authorizationUrl: "...", state: "..." }
```

### Handle OAuth Callback
```bash
POST /api/oauth/callback
Body: {
  "storeDomain": "store.myshopify.com",
  "code": "AUTHORIZATION_CODE",
  "storeName": "Store Name"
}
# Returns: { status: "success", store: {...} }
```

### List Authenticated Stores
```bash
GET /api/auth/stores
# Returns: { authenticated: 2, stores: [...] }
```

### Trigger Sync
```bash
POST /api/sync/shopify
# Fetches products from all authenticated stores
```

## 🎯 Step-by-Step for Each Store

### For Subimods:

1. **Generate Auth URL:**
```bash
curl -s -X POST http://localhost:8351/api/oauth/authorize \
  -H "Content-Type: application/json" \
  -d '{"storeDomain": "subimods.myshopify.com"}' | jq '.authorizationUrl'
```

2. **Copy the URL and open in browser** (or send to store owner)

3. **Store owner logs in and grants permission**

4. **Get authorization code from redirect URL** (appears in browser address bar)

5. **Exchange for access token:**
```bash
curl -X POST http://localhost:8351/api/oauth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "storeDomain": "subimods.myshopify.com",
    "code": "PASTE_CODE_HERE",
    "storeName": "Subimods"
  }'
```

6. **Verify it's configured:**
```bash
curl http://localhost:8351/api/auth/stores
```

7. **Trigger sync:**
```bash
curl -X POST http://localhost:8351/api/sync/shopify
```

8. **Check products appeared:**
```bash
curl http://localhost:8351/api/stores/status
```

## 🔐 Security

- Tokens are stored securely in `.shopify-tokens.json` with restricted permissions
- Credentials are loaded from `.env.shopify` (not in git)
- Never expose tokens in logs or UI
- Each store can revoke access anytime

## 📝 Stores Configuration

Update store domains if needed in `/backend/services/shopify-multistore.js`:

```javascript
const SHOPIFY_STORES = [
  { name: 'Subimods', domain: 'subimods.myshopify.com' },
  { name: 'Grimmspeed', domain: 'grimmspeed.myshopify.com' },
  // ... add more stores
];
```

## ⚠️ Troubleshooting

### "OAuth credentials not configured"
- Check `.env.shopify` file exists with credentials
- Restart backend: `tilt trigger autotuner-backend`

### "Authorization URL fails"
- Verify store domain is correct (should be `.myshopify.com`)
- Check client ID is correct

### "Code exchange fails"
- Code may be expired (valid for 10 minutes)
- Store domain must match authorization domain
- Check credentials in `.env.shopify`

### "No products fetched"
- Store may not have any products for WRX
- Check backend logs: `tilt logs autotuner-backend`
- Verify token is valid

## 🎉 What's Next

Once stores are connected:
1. ✅ Real products display in showcase
2. ✅ Real prices shown
3. ✅ Real images from stores
4. ✅ Discounts automatically tracked
5. ✅ Power gains extracted from descriptions

## 📞 Support

All endpoints are available at: `http://localhost:8351/api`

Key endpoints:
- `GET /api/oauth/status` - Check credentials
- `POST /api/oauth/authorize` - Get auth URL
- `POST /api/oauth/callback` - Handle redirect
- `GET /api/auth/stores` - List authenticated stores
- `POST /api/sync/shopify` - Sync all products
