# API Integration Status

## Testing Results (December 2025)

### Shopify Stores - Limited Public API Access

**Finding**: Shopify Storefront API requires storefront access tokens that are store-specific and not publicly available without the store owner's permission.

| Store | Platform | Public API | Status |
|-------|----------|------------|--------|
| Grimmspeed | Shopify | ❌ Requires token | 404 Not Found |
| Subimods | Shopify | ❌ Requires token | Need to test |
| IAG Performance | BigCommerce | ⚠️ Requires credentials | Need to test |
| COBB Tuning | Unknown | ❌ | 403 Forbidden |
| Torque Solution | Volusion | ❌ Requires partnership | Not available |

## Alternative Solutions

### Option 1: Web Scraping (RECOMMENDED FOR MVP)
**Pros**:
- Works immediately without requiring API access
- Can extract product data, images, prices
- Can run on schedule to update prices

**Cons**:
- Fragile if websites change structure
- Need to respect robots.txt and rate limits
- Slower than API calls

**Implementation**: Use Puppeteer/Playwright for dynamic content

### Option 2: Contact Store Owners for API Access
**Pros**:
- Official, reliable data
- Faster and more stable
- May get wholesale pricing

**Cons**:
- Requires business relationship
- May take time to establish
- May require fees or partnership

### Option 3: Hybrid Approach (CURRENT PLAN)
1. **Immediate**: Use current spreadsheet data + category images
2. **Phase 2**: Implement web scraping for price/inventory updates
3. **Phase 3**: Add API integrations as partnerships are established

## Current Implementation

For the MVP, we're using:
1. ✅ Manual spreadsheet import (31 parts already imported)
2. ✅ Unsplash images for categories
3. ✅ 3D WRX model with part highlighting
4. ⬜ Scheduled web scraping for price updates (to be implemented)

## Web Scraping Implementation Plan

### Target Sites for Scraping:
1. **Subimods** - Product catalog, prices, images
2. **Grimmspeed** - Performance specs, images
3. **IAG Performance** - Full catalog

### Scraping Strategy:
```javascript
// Use Puppeteer for JavaScript-heavy sites
import puppeteer from 'puppeteer';

async function scrapeSubimods(productUrl) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.goto(productUrl);

  // Extract data
  const data = await page.evaluate(() => ({
    name: document.querySelector('.product-name')?.textContent,
    price: document.querySelector('.price')?.textContent,
    image: document.querySelector('.product-image img')?.src,
    description: document.querySelector('.description')?.textContent
  }));

  await browser.close();
  return data;
}
```

### Rate Limiting:
- Max 1 request per 2 seconds per domain
- Run updates once per day
- Cache results in Redis

### Legal Compliance:
- Check robots.txt for each site
- Respect crawl-delay directives
- Add proper User-Agent
- Don't overload servers

## Next Steps

1. ✅ Complete 3D showcase interface
2. ⬜ Add Puppeteer dependency
3. ⬜ Create web scraper service
4. ⬜ Test scraping on 2-3 products
5. ⬜ Schedule daily price updates
6. ⬜ Add error handling and retries
7. ⬜ Monitor for website changes

## Future API Opportunities

Once the app gains traction, we can approach vendors for:
- **Wholesale/Dealer API Access**: May provide better pricing
- **Affiliate Programs**: Could generate revenue while providing data
- **Official Partnerships**: Integration with their systems

For now, the manual + scraping hybrid approach will work well for the showcase display.
