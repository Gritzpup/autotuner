/**
 * Shopify Storefront API Service
 * Fetches product data from Shopify-based stores (Grimmspeed, Subimods)
 */

const SHOPIFY_STORES = {
  grimmspeed: {
    url: 'grimmspeed.myshopify.com',
    name: 'Grimmspeed',
    vehicleTag: 'wrx' // Tag to filter WRX parts
  },
  subimods: {
    url: 'subimods-com.myshopify.com',
    name: 'Subimods',
    vehicleTag: '2008-wrx'
  }
};

// Shopify Storefront API version
const API_VERSION = '2024-01';

/**
 * GraphQL query to fetch products with all relevant data
 */
const PRODUCTS_QUERY = `
  query getProducts($first: Int!, $query: String) {
    products(first: $first, query: $query) {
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
          images(first: 5) {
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
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
                availableForSale
                sku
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
 * Fetch products from a Shopify store
 */
async function fetchShopifyProducts(storeKey, options = {}) {
  const store = SHOPIFY_STORES[storeKey];
  if (!store) {
    throw new Error(`Unknown store: ${storeKey}`);
  }

  const {
    limit = 250,
    query = '',
    cursor = null
  } = options;

  const endpoint = `https://${store.url}/api/${API_VERSION}/graphql.json`;

  // Build query string - filter by vehicle tag if specified
  let searchQuery = query;
  if (!searchQuery && store.vehicleTag) {
    searchQuery = `tag:${store.vehicleTag}`;
  }

  const variables = {
    first: limit,
    query: searchQuery || null,
    after: cursor
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        query: PRODUCTS_QUERY,
        variables
      })
    });

    if (!response.ok) {
      throw new Error(`Shopify API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (data.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(data.errors)}`);
    }

    return {
      products: data.data.products.edges.map(edge => edge.node),
      pageInfo: data.data.products.pageInfo,
      store: store.name
    };
  } catch (error) {
    console.error(`Error fetching from ${store.name}:`, error);
    throw error;
  }
}

/**
 * Transform Shopify product to our internal format
 */
function transformShopifyProduct(shopifyProduct, storeName) {
  const price = parseFloat(shopifyProduct.priceRange.minVariantPrice.amount);
  const compareAtPrice = shopifyProduct.compareAtPriceRange?.minVariantPrice?.amount
    ? parseFloat(shopifyProduct.compareAtPriceRange.minVariantPrice.amount)
    : price;

  const discount = compareAtPrice > price
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const discountedPrice = price;

  // Extract first image or use placeholder
  const images = shopifyProduct.images.edges.map(edge => edge.node);
  const primaryImage = images[0]?.url || null;

  // Categorize based on product type and tags
  const category = categorizeProduct(shopifyProduct.productType, shopifyProduct.tags);

  // Extract power gains from description (if available)
  const powerGains = extractPowerGains(shopifyProduct.description);

  return {
    id: `shopify-${shopifyProduct.id.split('/').pop()}`,
    name: shopifyProduct.title,
    description: shopifyProduct.description,
    category: category.category,
    subcategory: category.subcategory,
    manufacturer: shopifyProduct.vendor || storeName,
    brand: shopifyProduct.vendor || storeName,
    vehicle: '2008 Subaru WRX',
    price: compareAtPrice, // Original price
    discount,
    discountedPrice, // Actual selling price
    powerGain: powerGains.hp,
    torqueGain: powerGains.torque,
    url: shopifyProduct.onlineStoreUrl,
    imageUrl: primaryImage,
    images: images.map(img => img.url),
    inStock: shopifyProduct.availableForSale,
    sku: shopifyProduct.variants.edges[0]?.node.sku || null,
    tags: shopifyProduct.tags,
    source: 'shopify',
    sourceStore: storeName,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Categorize product based on type and tags
 */
function categorizeProduct(productType, tags) {
  const type = productType?.toLowerCase() || '';
  const tagStr = tags.join(' ').toLowerCase();
  const combined = `${type} ${tagStr}`;

  // Exhaust
  if (combined.match(/exhaust|muffler|catback|cat-back|downpipe|header|manifold/)) {
    if (combined.includes('downpipe')) return { category: 'exhaust', subcategory: 'downpipe' };
    if (combined.includes('catback') || combined.includes('cat-back')) return { category: 'exhaust', subcategory: 'catback' };
    return { category: 'exhaust', subcategory: 'general' };
  }

  // Turbo
  if (combined.match(/turbo|boost|intercooler|fmic|tmic/)) {
    if (combined.includes('intercooler')) return { category: 'cooling', subcategory: 'intercooler' };
    if (combined.includes('boost')) return { category: 'turbo', subcategory: 'boost_control' };
    return { category: 'turbo', subcategory: 'general' };
  }

  // Intake
  if (combined.match(/intake|air filter|cold air|cai/)) {
    return { category: 'intake', subcategory: 'cold_air' };
  }

  // Engine
  if (combined.match(/engine|valve|camshaft|piston|rod|bearing|gasket|oil/)) {
    return { category: 'engine', subcategory: 'internal' };
  }

  // Cooling
  if (combined.match(/cooling|radiator|coolant|fan/)) {
    return { category: 'cooling', subcategory: 'general' };
  }

  // Fuel
  if (combined.match(/fuel|pump|injector|rail|regulator/)) {
    return { category: 'fuel', subcategory: 'general' };
  }

  // Suspension
  if (combined.match(/suspension|coilover|strut|shock|spring|sway bar|control arm/)) {
    return { category: 'suspension', subcategory: 'general' };
  }

  // Wheels/Tires
  if (combined.match(/wheel|rim|tire|lug nut/)) {
    return { category: 'wheels', subcategory: 'general' };
  }

  // Brakes
  if (combined.match(/brake|rotor|pad|caliper|line/)) {
    return { category: 'brakes', subcategory: 'general' };
  }

  // Tuning
  if (combined.match(/tune|ecu|accessport|flash|chip/)) {
    return { category: 'tuning', subcategory: 'general' };
  }

  // Drivetrain
  if (combined.match(/clutch|transmission|differential|axle|driveshaft/)) {
    return { category: 'drivetrain', subcategory: 'general' };
  }

  // Exterior
  if (combined.match(/exterior|body|lip|spoiler|wing|hood|fender/)) {
    return { category: 'exterior', subcategory: 'general' };
  }

  // Interior
  if (combined.match(/interior|seat|shift knob|steering wheel|gauge/)) {
    return { category: 'interior', subcategory: 'general' };
  }

  return { category: 'other', subcategory: 'general' };
}

/**
 * Extract power gains from product description using regex patterns
 */
function extractPowerGains(description) {
  const hp = { hp: 0, torque: 0 };

  if (!description) return hp;

  // Patterns to match: "+15 HP", "15HP gain", "gain of 15 horsepower"
  const hpPatterns = [
    /\+?\s*(\d+)\s*(?:HP|hp|horsepower)/i,
    /(\d+)\s*(?:HP|hp|horsepower)\s*gain/i,
    /gain\s*of\s*(\d+)\s*(?:HP|hp|horsepower)/i
  ];

  const torquePatterns = [
    /\+?\s*(\d+)\s*(?:lb-ft|lbft|ft-lb|ftlb|torque)/i,
    /(\d+)\s*(?:lb-ft|lbft|ft-lb|ftlb)\s*gain/i,
    /gain\s*of\s*(\d+)\s*(?:lb-ft|lbft|ft-lb|ftlb)/i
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
 * Fetch all WRX parts from all Shopify stores
 */
async function fetchAllShopifyParts() {
  const allParts = [];

  for (const storeKey of Object.keys(SHOPIFY_STORES)) {
    try {
      console.log(`📦 Fetching from ${SHOPIFY_STORES[storeKey].name}...`);

      const result = await fetchShopifyProducts(storeKey);
      const transformed = result.products.map(p =>
        transformShopifyProduct(p, result.store)
      );

      allParts.push(...transformed);
      console.log(`✅ Found ${transformed.length} parts from ${result.store}`);

      // Rate limiting: 2 requests per second for Shopify
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`❌ Failed to fetch from ${storeKey}:`, error.message);
    }
  }

  console.log(`\n📊 Total parts fetched: ${allParts.length}`);
  return allParts;
}

export {
  fetchShopifyProducts,
  fetchAllShopifyParts,
  transformShopifyProduct,
  categorizeProduct,
  extractPowerGains,
  SHOPIFY_STORES
};
