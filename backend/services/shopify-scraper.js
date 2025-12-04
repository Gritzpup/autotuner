/**
 * Shopify Store Scraper
 * Scrapes public product data from Shopify stores without requiring API tokens
 * Uses the public Storefront GraphQL endpoint available on all Shopify stores
 */

const SHOPIFY_STORES = [
  { name: 'Subimods', domain: 'subimods.com' },
  { name: 'Grimmspeed', domain: 'grimmspeed.com' },
  { name: 'JDM Muscle USA', domain: 'jdmmuscleusa.com' },
  { name: 'Dasaita', domain: 'dasaita.com' },
  { name: 'Torque Solution', domain: 'torquesolution.com' },
  { name: 'Conceptz Performance', domain: 'conceptzperformance.com' },
  { name: 'BAG Riders', domain: 'bagriders.com' },
  { name: 'Low Glow', domain: 'lowglow.com' },
  { name: 'Outfront Motorsports', domain: 'outfrontmotorsports.com' },
  { name: 'Tomi Oka Racing', domain: 'tomiokaracing.com' },
  { name: 'P2P Racing', domain: 'p2pracing.com' },
  { name: 'Litespeed Racing', domain: 'litespeedracing.com' },
  { name: 'Turn In Concepts', domain: 'turninconcepts.com' },
  { name: 'WRX Daily', domain: 'wrxdaily.com' },
  { name: 'Martini Works', domain: 'martiniworks.com' },
  { name: 'Ichiban Engineering', domain: 'ichiban.engineering' },
  { name: 'Racer X Fabrication', domain: 'racerxfabrication.com' },
  { name: 'Ultimate Racing', domain: 'ultimate-racing.com' },
  { name: 'JX B Performance', domain: 'jxbperformance.com' },
  { name: 'Lowered Lifestyle', domain: 'loweredlifestyle.com' },
  { name: 'The Alloy Shed', domain: 'thealloyshed.com' },
  { name: 'Smeedia', domain: 'smeedia.shop' },
  { name: 'Five O Motorsport', domain: 'fiveomotorsport.com' },
  { name: 'West Bend Dyno', domain: 'westbenddyno.com' },
];

const API_VERSION = '2024-01';

/**
 * GraphQL query for Shopify's public Storefront API (no auth needed)
 */
const STOREFRONT_QUERY = `
  query {
    products(first: 250) {
      edges {
        node {
          id
          title
          description
          handle
          vendor
          productType
          images(first: 5) {
            edges {
              node {
                url
                altText
              }
            }
          }
          variants(first: 5) {
            edges {
              node {
                id
                title
                priceV2 {
                  amount
                  currencyCode
                }
                compareAtPriceV2 {
                  amount
                  currencyCode
                }
                available
              }
            }
          }
        }
      }
    }
  }
`;

/**
 * Scrape public Storefront GraphQL endpoint from a Shopify store
 * This works without authentication - Shopify allows public API access
 */
async function scrapeShopifyStore(storeConfig, options = {}) {
  try {
    // Try common Shopify domain patterns
    let myshopifyDomain = storeConfig.domain;

    // If already myshopify.com, use as-is
    if (!myshopifyDomain.includes('.myshopify.com')) {
      // Convert custom domain to myshopify format
      myshopifyDomain = myshopifyDomain.replace('.com', '').replace('www.', '') + '.myshopify.com';
    }

    const domains = [
      `https://${storeConfig.domain}/api/${API_VERSION}/graphql.json`,
      `https://www.${storeConfig.domain}/api/${API_VERSION}/graphql.json`,
      `https://${myshopifyDomain}/api/${API_VERSION}/graphql.json`,
    ];

    let response = null;
    let lastError = null;

    // Try each domain format
    for (const endpoint of domains) {
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'AutoTuner/1.0 (+https://github.com/autotuner)',
          },
          body: JSON.stringify({
            query: STOREFRONT_QUERY,
          }),
        });

        if (response.ok) break; // Found working endpoint
      } catch (error) {
        lastError = error;
        continue; // Try next domain
      }
    }

    if (!response || !response.ok) {
      return {
        products: [],
        store: storeConfig.name,
        domain: storeConfig.domain,
        error: true,
        status: 'NO_API',
        message: 'Could not reach Shopify store public API',
      };
    }

    const data = await response.json();

    if (data.errors) {
      console.warn(`⚠️  ${storeConfig.name}: GraphQL Error - ${data.errors[0]?.message}`);
      return {
        products: [],
        store: storeConfig.name,
        domain: storeConfig.domain,
        error: true,
        status: 'GRAPHQL_ERROR',
        message: data.errors[0]?.message || 'GraphQL error',
      };
    }

    const products = data.data?.products?.edges?.map((edge) => edge.node) || [];

    return {
      products,
      store: storeConfig.name,
      domain: storeConfig.domain,
      status: products.length > 0 ? 'OK' : 'NO_PRODUCTS',
      productCount: products.length,
    };
  } catch (error) {
    console.warn(`⚠️  ${storeConfig.name}: ${error.message}`);
    return {
      products: [],
      store: storeConfig.name,
      domain: storeConfig.domain,
      error: true,
      status: 'ERROR',
      message: error.message,
    };
  }
}

/**
 * Scrape from all Shopify stores in parallel
 */
async function scrapeAllShopifyStores(options = {}) {
  const results = [];
  const statuses = [];

  console.log(`\n🛍️  Scraping ${SHOPIFY_STORES.length} Shopify stores...\n`);

  // Scrape all stores in parallel with concurrency limit
  const batchSize = 5;
  for (let i = 0; i < SHOPIFY_STORES.length; i += batchSize) {
    const batch = SHOPIFY_STORES.slice(i, i + batchSize);
    const promises = batch.map((store) => scrapeShopifyStore(store, options));
    const batchResults = await Promise.all(promises);

    results.push(...batchResults);

    // Add a small delay between batches to be respectful to servers
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  // Compile statistics
  const successCount = results.filter((r) => r.status === 'OK').length;
  const partCount = results.reduce((sum, r) => sum + r.productCount, 0);

  console.log(`✅ Successfully scraped ${successCount}/${SHOPIFY_STORES.length} stores`);
  console.log(`📦 Scraped ${partCount} total products\n`);

  return results;
}

/**
 * Transform scraped Shopify product to internal format
 */
function transformScrapedProduct(shopifyProduct, storeName, storeDomain) {
  const variant = shopifyProduct.variants?.edges?.[0]?.node;

  if (!variant) {
    return null; // Skip products without pricing
  }

  const price = parseFloat(variant.priceV2?.amount || 0);
  const compareAtPrice = parseFloat(variant.compareAtPriceV2?.amount || price);

  const discount =
    compareAtPrice > price
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : 0;

  const images = shopifyProduct.images?.edges?.map((edge) => edge.node.url) || [];

  const category = categorizeProduct(
    shopifyProduct.productType,
    shopifyProduct.title,
    shopifyProduct.description
  );

  const powerGains = extractPowerGains(shopifyProduct.description || '');

  return {
    id: `shopify-${storeName}-${shopifyProduct.handle}`,
    name: shopifyProduct.title,
    description: shopifyProduct.description || '',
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
    images: images,
    primaryImage: images[0] || null,
    imageCount: images.length,
    inStock: variant.available || false,
    sku: variant.title || null,
    source: 'shopify-scrape',
    sourceStore: storeName,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * RockAuto-style categorization
 */
function categorizeProduct(productType, title, description) {
  const combined = `${(productType || '').toLowerCase()} ${title.toLowerCase()} ${(description || '').toLowerCase()}`;

  const mainCategories = {
    Engine: /engine|motor|block|head|gasket|valve|cam|piston|rod|bearing|oil|turbo/i,
    Drivetrain: /transmission|clutch|differential|axle|cv|driveshaft|flywheel/i,
    Suspension: /suspension|coil|spring|strut|shock|lower arm|tie rod|sway bar|control arm/i,
    Brakes: /brake|rotor|pad|caliper|line|hose|master cylinder|abs/i,
    Cooling: /cooling|radiator|coolant|fan|intercooler|thermostat/i,
    Exhaust: /exhaust|muffler|catback|downpipe|header|manifold|tip/i,
    'Fuel System': /fuel|pump|injector|rail|regulator|filter|tank/i,
    Steering: /steering|wheel|column|rack|pinion/i,
    'Wheels & Tires': /wheel|tire|rim|lug|spoke|track/i,
    Exterior: /exterior|body|lip|spoiler|wing|hood|fender|bumper|trim|grille/i,
    Interior: /interior|seat|shifter|dashboard|door|panel|carpet/i,
    Lighting: /light|lamp|bulb|headlight|taillight|led|hid/i,
    Electronics: /electronics|sensor|module|computer|ecm|pcm|switch|relay|plug|wire/i,
    Performance: /tune|tuning|chip|flash|accessport|ecu|power|boost/i,
  };

  let mainCat = 'Other';
  for (const [cat, pattern] of Object.entries(mainCategories)) {
    if (pattern.test(combined)) {
      mainCat = cat;
      break;
    }
  }

  return { main: mainCat, sub: 'General' };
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

export {
  scrapeAllShopifyStores,
  scrapeShopifyStore,
  transformScrapedProduct,
  SHOPIFY_STORES,
};
