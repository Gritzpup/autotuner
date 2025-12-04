# API Integration Plan for AutoTuner

## Research Summary

Successfully identified ecommerce platforms used by each manufacturer:

| Manufacturer | Platform | API Available | Notes |
|-------------|----------|---------------|-------|
| **Grimmspeed** | Shopify | ✅ Yes | Shopify Storefront API |
| **Subimods** | Shopify | ✅ Yes | Shopify Storefront API (myshopify.com) |
| **IAG Performance** | BigCommerce | ✅ Yes | BigCommerce GraphQL API |
| **COBB Tuning** | Unknown | ⚠️ Limited | 403 forbidden on fetch, has dealer portal |
| **Torque Solution** | Volusion | ⚠️ Limited | Volusion API requires partnership |

## Available Integration Options

### 1. Shopify Storefront API (Grimmspeed, Subimods)

**Access**: Public API with storefront access token

**Endpoints**:
- GraphQL endpoint: `https://{store}.myshopify.com/api/2024-01/graphql.json`
- Product catalog, inventory, pricing, images
- No authentication needed for public storefronts

**Data Available**:
- ✅ Product names, descriptions
- ✅ Prices (retail, sale prices)
- ✅ Product images (high quality)
- ✅ Inventory status
- ✅ Product variants/options
- ✅ Categories/collections
- ❌ Power/torque specs (not standard, would need web scraping)

**Rate Limits**: 2 requests/second per storefront token

**Implementation Effort**: LOW - Well documented, GraphQL API

### 2. BigCommerce API (IAG Performance)

**Access**: Requires API credentials (store hash + token)

**Endpoints**:
- GraphQL: `https://store-{hash}.mybigcommerce.com/graphql`
- REST API: `https://api.bigcommerce.com/stores/{store_hash}/v3/catalog/products`

**Data Available**:
- ✅ Product catalog with full specs
- ✅ Pricing, discounts
- ✅ High-resolution images
- ✅ Categories
- ✅ Custom fields (could include power specs)
- ✅ Inventory levels

**Rate Limits**: 20,000 requests/hour

**Implementation Effort**: MEDIUM - Need API credentials from store owner

### 3. Volusion (Torque Solution)

**Access**: Partner API - requires business relationship

**Limitations**:
- Not publicly accessible
- Requires Volusion partner status or store owner credentials
- Legacy platform (less common)

**Implementation Effort**: HIGH - Would need authorization

### 4. COBB Tuning

**Status**: Website returned 403 (likely bot protection)

**Options**:
- Contact for dealer API access
- Web scraping with proper headers/user agent
- Manual data entry from dealer portal

**Implementation Effort**: HIGH - Need business relationship

## Recommended Implementation Strategy

### Phase 1: Shopify Integration (IMMEDIATE)
1. ✅ **Grimmspeed** via Shopify Storefront API
2. ✅ **Subimods** via Shopify Storefront API

**Why First**:
- Public API, no auth required
- Well-documented GraphQL endpoint
- Two manufacturers = maximum parts coverage
- Can be implemented today

**Implementation**:
```javascript
// GraphQL query to Shopify
const query = `{
  products(first: 250, query: "tag:2008 WRX") {
    edges {
      node {
        title
        description
        handle
        priceRange {
          minVariantPrice {
            amount
          }
        }
        compareAtPriceRange {
          minVariantPrice {
            amount
          }
        }
        images(first: 5) {
          edges {
            node {
              url
            }
          }
        }
        tags
        productType
        vendor
      }
    }
  }
}
```

### Phase 2: BigCommerce Integration (NEXT)
3. ✅ **IAG Performance** via BigCommerce API

**Requirements**:
- Need API credentials (can request as developer)
- Or use public GraphQL if available
- Store hash: `store-40kcmfrwg5`

### Phase 3: Alternative Solutions (LATER)
4. **COBB Tuning**: Web scraping or manual integration
5. **Torque Solution**: Web scraping or manual integration

## Power/Torque Data Challenge

**Problem**: Ecommerce platforms don't have standardized fields for horsepower/torque gains

**Solutions**:
1. **Web Scraping**: Parse product descriptions for "+15 HP" patterns
2. **Custom Fields**: Some stores use custom product fields
3. **Manual Database**: Maintain our own power specs DB
4. **AI Extraction**: Use LLM to extract specs from descriptions
5. **Community Database**: Build crowdsourced performance data

**Recommended**: Hybrid approach
- Pull product/price/image from APIs
- Use AI to extract power specs from descriptions
- Manual override database for verified specs

## Next Steps

1. ✅ Set up Shopify Storefront API integration
2. ✅ Create product sync service for Grimmspeed
3. ✅ Create product sync service for Subimods
4. ⬜ Test and validate data quality
5. ⬜ Add AI-powered spec extraction from descriptions
6. ⬜ Create admin interface for manual spec overrides
7. ⬜ Schedule daily sync jobs
8. ⬜ Add BigCommerce integration for IAG

## Files to Create/Modify

```
backend/
├── services/
│   ├── shopify-api.js        # Shopify API client
│   ├── bigcommerce-api.js    # BigCommerce API client
│   ├── product-sync.js       # Sync orchestrator
│   └── spec-extractor.js     # AI-powered spec extraction
├── import-shopify.js         # CLI tool for Shopify import
├── import-bigcommerce.js     # CLI tool for BigCommerce import
└── .env                      # API credentials
```

## Environment Variables Needed

```bash
# Shopify (public, no auth needed)
GRIMMSPEED_SHOP_URL=grimmspeed.myshopify.com
SUBIMODS_SHOP_URL=subimods-com.myshopify.com

# BigCommerce (need credentials)
IAG_STORE_HASH=40kcmfrwg5
IAG_API_TOKEN=<need to request>

# Optional: OpenAI for spec extraction
OPENAI_API_KEY=<your_key>
```

## Expected Results

After Phase 1+2 implementation:
- ✅ 200+ WRX parts with real images
- ✅ Live pricing updates
- ✅ Accurate inventory status
- ✅ Discount tracking
- ✅ High-quality product images
- ⚠️ Power specs (extracted or manual)

## Cost Analysis

| Service | Cost | Rate Limit | Notes |
|---------|------|------------|-------|
| Shopify Storefront API | FREE | 2 req/sec | Public access |
| BigCommerce API | FREE | 20k req/hr | Need credentials |
| OpenAI GPT-4 (spec extraction) | ~$0.01/part | 10k TPM | Optional |

**Total Monthly Cost**: $0-10 depending on AI usage
