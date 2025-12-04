/**
 * Shopify Multi-Store API Client
 * Manages multiple Shopify stores and fetches unified product data
 * Uses authentication tokens from ShopifyAuthService for secure API access
 * Falls back to public Storefront API when authenticated API unavailable
 */

import ShopifyAuthService from './shopify-auth.js';
import { scrapeShopifyStore, transformScrapedProduct } from './shopify-scraper.js';

const authService = new ShopifyAuthService();

// List of all target Shopify stores (tokens loaded from auth service)
const SHOPIFY_STORES = [
  { name: 'Subimods', domain: 'subimods.myshopify.com' },
  { name: 'Grimmspeed', domain: 'grimmspeed.myshopify.com' },
  { name: 'JDM Muscle USA', domain: 'jdmmuscleusa.myshopify.com' },
  { name: 'Dasaita', domain: 'dasaita.myshopify.com' },
  { name: 'Torque Solution', domain: 'torquesolution.myshopify.com' },
  { name: 'Conceptz Performance', domain: 'conceptzperformance.myshopify.com' },
  { name: 'BAG Riders', domain: 'bagriders.myshopify.com' },
  { name: 'Low Glow', domain: 'lowglow.myshopify.com' },
  { name: 'Outfront Motorsports', domain: 'outfrontmotorsports.myshopify.com' },
  { name: 'Tomi Oka Racing', domain: 'tomiokaracing.myshopify.com' },
  { name: 'P2P Racing', domain: 'p2pracing.myshopify.com' },
  { name: 'Litespeed Racing', domain: 'litespeedracing.myshopify.com' },
  { name: 'Turn In Concepts', domain: 'turninconcepts.myshopify.com' },
  { name: 'WRX Daily', domain: 'wrxdaily.myshopify.com' },
  { name: 'Martini Works', domain: 'martiniworks.myshopify.com' },
  { name: 'Ichiban Engineering', domain: 'ichiban.myshopify.com' },
  { name: 'Racer X Fabrication', domain: 'racerxfabrication.myshopify.com' },
  { name: 'Ultimate Racing', domain: 'ultimate-racing.myshopify.com' },
  { name: 'JX B Performance', domain: 'jxbperformance.myshopify.com' },
  { name: 'Lowered Lifestyle', domain: 'loweredlifestyle.myshopify.com' },
  { name: 'The Alloy Shed', domain: 'thealloyshed.myshopify.com' },
  { name: 'Smeedia', domain: 'smeedia.myshopify.com' },
  { name: 'Five O Motorsport', domain: 'fiveomotorsport.myshopify.com' },
  { name: 'West Bend Dyno', domain: 'westbenddyno.myshopify.com' },
];

const API_VERSION = '2024-01';

/**
 * Unified GraphQL query for fetching products from any Shopify store
 */
const PRODUCTS_QUERY = `
  query getProducts($first: Int!, $query: String, $after: String) {
    products(first: $first, query: $query, after: $after, sortKey: CREATED_AT) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          title
          description
          descriptionHtml
          handle
          vendor
          productType
          tags
          onlineStoreUrl
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          compareAtPriceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          images(first: 10) {
            edges {
              node {
                id
                url
                altText
                width
                height
              }
            }
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                sku
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
                availableForSale
              }
            }
          }
          availableForSale
          createdAt
          updatedAt
        }
      }
    }
  }
`;

/**
 * Fetch products from a specific Shopify store using authenticated API token
 */
async function fetchShopifyStore(storeConfig, options = {}) {
  const { limit = 250, query = '' } = options;

  // Check if we have an authenticated token for this store
  const authToken = authService.getStoreToken(storeConfig.name);

  if (authToken) {
    // Try authenticated endpoint first (private API with full access)
    const endpoint = `https://${storeConfig.domain}/api/${API_VERSION}/graphql.json`;

    const variables = {
      first: limit,
      query: query || null,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': authToken.token,
        },
        body: JSON.stringify({
          query: PRODUCTS_QUERY,
          variables,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${storeConfig.domain}`);
      }

      const data = await response.json();

      if (data.errors) {
        // Check for specific error types
        const errorMsg = data.errors[0]?.message || 'API error';
        if (errorMsg.includes('Invalid API credentials') || errorMsg.includes('unauthorized')) {
          // Fall back to scraper
          console.log(`   Falling back to public API for ${storeConfig.name}...`);
          return await fetchShopifyStoreWithFallback(storeConfig, options);
        }
        return { products: [], store: storeConfig.name, error: true, status: 'API_ERROR', message: errorMsg };
      }

      return {
        products: data.data?.products?.edges?.map(edge => edge.node) || [],
        pageInfo: data.data?.products?.pageInfo,
        store: storeConfig.name,
        domain: storeConfig.domain,
        status: 'OK'
      };
    } catch (error) {
      console.warn(`⚠️  ${storeConfig.name}: ${error.message}`);
      // Fall back to scraper if authenticated request fails
      console.log(`   Falling back to public API for ${storeConfig.name}...`);
      return await fetchShopifyStoreWithFallback(storeConfig, options);
    }
  } else {
    // No auth token - use public Storefront API via scraper
    return await fetchShopifyStoreWithFallback(storeConfig, options);
  }
}

/**
 * Fallback function - fetch using public Storefront API
 */
async function fetchShopifyStoreWithFallback(storeConfig, options = {}) {
  try {
    const scrapedData = await scrapeShopifyStore(storeConfig, options);
    if (scrapedData.products && scrapedData.products.length > 0) {
      return {
        products: scrapedData.products,
        store: storeConfig.name,
        domain: storeConfig.domain,
        status: 'OK',
        message: 'Fetched via public API'
      };
    } else {
      return {
        products: [],
        store: storeConfig.name,
        domain: storeConfig.domain,
        error: true,
        status: 'NO_PRODUCTS',
        message: 'No products found'
      };
    }
  } catch (error) {
    console.warn(`❌ ${storeConfig.name}: Public API also failed: ${error.message}`);
    return {
      products: [],
      store: storeConfig.name,
      domain: storeConfig.domain,
      error: true,
      status: 'ERROR',
      message: error.message
    };
  }
}

/**
 * Fetch from all Shopify stores in parallel
 */
async function fetchAllShopifyStores(options = {}) {
  const results = [];
  const statuses = [];

  console.log(`\n🛍️  Fetching from ${SHOPIFY_STORES.length} Shopify stores...\n`);

  // Fetch all stores in parallel with concurrency limit
  const batchSize = 5;
  for (let i = 0; i < SHOPIFY_STORES.length; i += batchSize) {
    const batch = SHOPIFY_STORES.slice(i, i + batchSize);
    const promises = batch.map(store => fetchShopifyStore(store, options));
    const batchResults = await Promise.all(promises);

    results.push(...batchResults);

    // Add a small delay between batches to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  // Compile statistics
  const successCount = results.filter(r => r.status === 'OK').length;
  const partCount = results.reduce((sum, r) => sum + r.products.length, 0);

  console.log(`✅ Connected to ${successCount}/${SHOPIFY_STORES.length} stores`);
  console.log(`📦 Fetched ${partCount} total products\n`);

  return results;
}

/**
 * Transform Shopify product to internal format with detailed metadata
 */
function transformShopifyProduct(shopifyProduct, storeName, storeDomain) {
  const price = parseFloat(shopifyProduct.priceRange.minVariantPrice.amount);
  const compareAtPrice = shopifyProduct.compareAtPriceRange?.minVariantPrice?.amount
    ? parseFloat(shopifyProduct.compareAtPriceRange.minVariantPrice.amount)
    : price;

  const discount = compareAtPrice > price
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const images = shopifyProduct.images.edges.map(edge => edge.node.url);

  const category = categorizeShopifyProduct(
    shopifyProduct.productType,
    shopifyProduct.tags,
    shopifyProduct.title
  );

  const powerGains = extractPowerGains(shopifyProduct.description);

  return {
    id: `shopify-${shopifyProduct.id.split('/').pop()}`,
    name: shopifyProduct.title,
    description: shopifyProduct.description,
    descriptionHtml: shopifyProduct.descriptionHtml,
    category: category.main,
    subcategory: category.sub,
    manufacturer: shopifyProduct.vendor || storeName,
    brand: shopifyProduct.vendor || storeName,
    store: storeName,
    storeDomain,
    vehicle: '2008 Subaru WRX',
    price: compareAtPrice,
    discount,
    discountedPrice: price,
    powerGain: powerGains.hp,
    torqueGain: powerGains.torque,
    url: shopifyProduct.onlineStoreUrl,
    images: images,
    primaryImage: images[0] || null,
    imageCount: images.length,
    inStock: shopifyProduct.availableForSale,
    sku: shopifyProduct.variants.edges[0]?.node.sku || null,
    tags: shopifyProduct.tags,
    source: 'shopify',
    sourceStore: storeName,
    lastUpdated: new Date().toISOString(),
    shopifyProductId: shopifyProduct.id,
    shopifyHandle: shopifyProduct.handle,
  };
}

/**
 * RockAuto-style categorization system
 */
function categorizeShopifyProduct(productType, tags, title) {
  const combined = `${(productType || '').toLowerCase()} ${tags.join(' ').toLowerCase()} ${title.toLowerCase()}`;

  // Main categories (RockAuto-style)
  const mainCategories = {
    'Engine': /engine|motor|block|head|gasket|valve|cam|piston|rod|bearing|oil|turbo/i,
    'Drivetrain': /transmission|clutch|differential|axle|cv|driveshaft|flywheel/i,
    'Suspension': /suspension|coil|spring|strut|shock|lower arm|tie rod|sway bar|control arm/i,
    'Brakes': /brake|rotor|pad|caliper|line|hose|master cylinder|abs/i,
    'Cooling': /cooling|radiator|coolant|fan|intercooler|thermostat/i,
    'Exhaust': /exhaust|muffler|catback|downpipe|header|manifold|tip/i,
    'Fuel System': /fuel|pump|injector|rail|regulator|filter|tank/i,
    'Steering': /steering|wheel|column|rack|pinion|power steering/i,
    'Wheels & Tires': /wheel|tire|rim|lug|spoke|rim|track|brake|caliper/i,
    'Exterior': /exterior|body|lip|spoiler|wing|hood|fender|bumper|trim|grille/i,
    'Interior': /interior|seat|shifter|dashboard|door|panel|carpet|headliner/i,
    'Lighting': /light|lamp|bulb|headlight|taillight|led|hid/i,
    'Electronics': /electronics|sensor|module|computer|ecm|pcm|switch|relay|plug|wire/i,
    'Performance': /tune|tuning|chip|flash|accessport|ecu|power|boost/i,
  };

  // Subcategories (RockAuto-style)
  const subCategories = {
    'Engine': {
      'Internal': /block|head|piston|rod|bearing|valve|cam|crank/i,
      'External': /pulley|cover|pan|gasket|seal|hose|clamp/i,
      'Turbo': /turbo|supercharger|boost/i,
      'Fuel': /injector|pump|rail|filter|regulator/i,
    },
    'Drivetrain': {
      'Transmission': /transmission|gearbox|shift/i,
      'Clutch': /clutch|plate|pressure|release/i,
      'Differential': /differential|gear|lsd|locker/i,
      'Axles': /axle|shaft|cv|joint/i,
    },
    'Suspension': {
      'Coilovers': /coil|coilover|lowering/i,
      'Springs': /spring|rate/i,
      'Struts': /strut|damper|shock/i,
      'Bushings': /bushing|isolator/i,
      'Arms': /arm|control|lower|upper|tie rod/i,
    },
    'Brakes': {
      'Rotors': /rotor|disc/i,
      'Pads': /pad|friction/i,
      'Caliper': /caliper|bracket/i,
      'Lines': /line|hose|brake fluid/i,
    },
    'Exhaust': {
      'Catback': /catback|cat-back/i,
      'Downpipe': /downpipe|down-pipe/i,
      'Headers': /header|manifold/i,
      'Tips': /tip|muffler/i,
    },
  };

  // Find main category
  let mainCat = 'Other';
  for (const [cat, pattern] of Object.entries(mainCategories)) {
    if (pattern.test(combined)) {
      mainCat = cat;
      break;
    }
  }

  // Find subcategory
  let subCat = 'General';
  if (subCategories[mainCat]) {
    for (const [sub, pattern] of Object.entries(subCategories[mainCat])) {
      if (pattern.test(combined)) {
        subCat = sub;
        break;
      }
    }
  }

  return { main: mainCat, sub: subCat };
}

/**
 * Extract power gains from product description
 */
function extractPowerGains(description) {
  const hp = { hp: 0, torque: 0 };

  if (!description) return hp;

  const hpPatterns = [
    /\+?\s*(\d+)\s*(?:HP|hp|horsepower)/i,
    /(\d+)\s*(?:HP|hp|horsepower)\s*gain/i,
  ];

  const torquePatterns = [
    /\+?\s*(\d+)\s*(?:lb-ft|lbft|ft-lb|ftlb|torque)/i,
    /(\d+)\s*(?:lb-ft|lbft|ft-lb|ftlb)\s*gain/i,
  ];

  for (const pattern of hpPatterns) {
    const match = description.match(pattern);
    if (match) {
      hp.hp = parseInt(match[1], 10);
      break;
    }
  }

  for (const pattern of torquePatterns) {
    const match = description.match(pattern);
    if (match) {
      hp.torque = parseInt(match[1], 10);
      break;
    }
  }

  return hp;
}

/**
 * Get store status
 */
function getStoreStatus(result) {
  if (result.status === 'OK') return { icon: '🟢', label: 'OK', color: 'green' };
  if (result.status === 'API_BLOCKED') return { icon: '🔴', label: 'API Blocked', color: 'red' };
  if (result.status === 'ERROR') return { icon: '🟡', label: 'Error', color: 'yellow' };
  return { icon: '⚪', label: 'Unknown', color: 'gray' };
}

export {
  fetchAllShopifyStores,
  fetchShopifyStore,
  transformShopifyProduct,
  categorizeShopifyProduct,
  extractPowerGains,
  getStoreStatus,
  SHOPIFY_STORES,
};
