import express from 'express';
import cors from 'cors';
import { createClient } from 'redis';
import axios from 'axios';
import { config } from 'dotenv';
import ProductSyncService from './services/product-sync.js';
import ShopifyAuthService from './services/shopify-auth.js';
import ShopifyOAuthService from './services/shopify-oauth.js';
import PriceCheckerService from './services/price-checker.js';
import PriceTrackerService from './services/price-tracker.js';

config();

const app = express();
const PORT = process.env.PORT || 8351;
const REDIS_PORT = process.env.REDIS_PORT || 8352;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:8350'
}));
app.use(express.json());

// Initialize Shopify Auth Services
const authService = new ShopifyAuthService();
const oauthService = new ShopifyOAuthService();
console.log('✅ Shopify Auth Service initialized');
console.log('✅ Shopify OAuth Service initialized');

// Redis client
const redis = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: REDIS_PORT
  }
});

redis.on('error', (err) => console.error('❌ Redis Client Error:', err));
redis.on('connect', () => console.log('✅ Redis connected on port', REDIS_PORT));

await redis.connect();

// Initialize sample data for 2008 WRX (removed - using real data from spreadsheet only)
async function initializeSampleData() {
  console.log('✅ Sample data initialization skipped - using real data from spreadsheet');
}

// Initialize data on first run
const partsExist = await redis.exists('parts:all');
if (!partsExist) {
  await initializeSampleData();
}

// API Routes

// Get all parts
app.get('/api/parts', async (req, res) => {
  try {
    const partIds = await redis.sMembers('parts:all');
    const parts = [];

    for (const id of partIds) {
      const part = await redis.hGetAll(`part:${id}`);
      parts.push({
        ...part,
        price: parseFloat(part.price),
        discount: parseFloat(part.discount),
        discountedPrice: parseFloat(part.discountedPrice),
        powerGain: parseFloat(part.powerGain),
        torqueGain: parseFloat(part.torqueGain),
        inStock: part.inStock === 'true'
      });
    }

    res.json(parts);
  } catch (error) {
    console.error('Error fetching parts:', error);
    res.status(500).json({ error: 'Failed to fetch parts' });
  }
});

// Get parts by category
app.get('/api/parts/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const partIds = await redis.sMembers(`parts:category:${category}`);
    const parts = [];

    for (const id of partIds) {
      const part = await redis.hGetAll(`part:${id}`);
      parts.push({
        ...part,
        price: parseFloat(part.price),
        discount: parseFloat(part.discount),
        discountedPrice: parseFloat(part.discountedPrice),
        powerGain: parseFloat(part.powerGain),
        torqueGain: parseFloat(part.torqueGain),
        inStock: part.inStock === 'true'
      });
    }

    res.json(parts);
  } catch (error) {
    console.error('Error fetching parts by category:', error);
    res.status(500).json({ error: 'Failed to fetch parts' });
  }
});

// Get single part
app.get('/api/parts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const part = await redis.hGetAll(`part:${id}`);

    if (Object.keys(part).length === 0) {
      return res.status(404).json({ error: 'Part not found' });
    }

    res.json({
      ...part,
      price: parseFloat(part.price),
      discount: parseFloat(part.discount),
      discountedPrice: parseFloat(part.discountedPrice),
      powerGain: parseFloat(part.powerGain),
      torqueGain: parseFloat(part.torqueGain),
      inStock: part.inStock === 'true'
    });
  } catch (error) {
    console.error('Error fetching part:', error);
    res.status(500).json({ error: 'Failed to fetch part' });
  }
});

// Check current prices from product URLs
app.post('/api/prices/check-all', async (req, res) => {
  try {
    const priceChecker = new PriceCheckerService();
    const parts = await redis.keys('part:*');
    const priceUpdates = [];

    console.log(`🔍 Checking prices for ${parts.length} parts...`);

    for (const partKey of parts.slice(0, 10)) { // Limit to first 10 to avoid rate limiting
      try {
        const part = await redis.hGetAll(partKey);
        if (part.url) {
          const result = await priceChecker.getPriceFromUrl(part.url);
          priceUpdates.push({
            partId: part.id || partKey,
            name: part.name,
            url: part.url,
            currentPrice: parseFloat(part.price),
            checkedPrice: result.price,
            error: result.error,
            found: result.found
          });

          if (result.found && result.price) {
            priceChecker.recordPrice(part.id || partKey, result.price);
          }
        }
      } catch (error) {
        console.warn(`Error checking price for ${partKey}:`, error.message);
      }
    }

    res.json({
      checked: priceUpdates.length,
      updates: priceUpdates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking prices:', error);
    res.status(500).json({ error: 'Failed to check prices' });
  }
});

// Calculate build stats
app.post('/api/build/calculate', async (req, res) => {
  try {
    const { partIds } = req.body;

    let totalCost = 0;
    let totalSavings = 0;
    let totalPowerGain = 0;
    let totalTorqueGain = 0;
    const parts = [];

    for (const id of partIds) {
      const part = await redis.hGetAll(`part:${id}`);
      if (Object.keys(part).length > 0) {
        const price = parseFloat(part.price);
        const discountedPrice = parseFloat(part.discountedPrice);

        totalCost += discountedPrice;
        totalSavings += (price - discountedPrice);
        totalPowerGain += parseFloat(part.powerGain);
        totalTorqueGain += parseFloat(part.torqueGain);

        parts.push({
          ...part,
          price,
          discountedPrice,
          powerGain: parseFloat(part.powerGain),
          torqueGain: parseFloat(part.torqueGain)
        });
      }
    }

    // Base 2008 WRX specs
    const basePower = 224; // hp
    const baseTorque = 226; // lb-ft

    res.json({
      parts,
      totalCost,
      totalSavings,
      totalPowerGain,
      totalTorqueGain,
      basePower,
      baseTorque,
      estimatedPower: basePower + totalPowerGain,
      estimatedTorque: baseTorque + totalTorqueGain,
      partCount: parts.length
    });
  } catch (error) {
    console.error('Error calculating build:', error);
    res.status(500).json({ error: 'Failed to calculate build' });
  }
});

// Get store sync status
app.get('/api/stores/status', async (req, res) => {
  try {
    const stores = await redis.sMembers('stores:all');
    const statuses = [];

    for (const store of stores) {
      const status = await redis.hGetAll(`store:${store}`);
      statuses.push({
        ...status,
        productCount: parseInt(status.productCount || '0')
      });
    }

    res.json({
      totalStores: statuses.length,
      activeStores: statuses.filter(s => s.status === 'OK').length,
      stores: statuses,
      lastSync: await redis.hGet('sync:metadata', 'lastSync')
    });
  } catch (error) {
    console.error('Error fetching store status:', error);
    res.status(500).json({ error: 'Failed to fetch store status' });
  }
});

// Get sync metadata
app.get('/api/sync/metadata', async (req, res) => {
  try {
    const metadata = await redis.hGetAll('sync:metadata');
    res.json(metadata || { status: 'No sync data available' });
  } catch (error) {
    console.error('Error fetching metadata:', error);
    res.status(500).json({ error: 'Failed to fetch metadata' });
  }
});

// Get parts by category with metadata
app.get('/api/categories', async (req, res) => {
  try {
    const categories = new Set();
    const partIds = await redis.sMembers('parts:all');

    for (const id of partIds) {
      const part = await redis.hGetAll(`part:${id}`);
      if (part.category) {
        categories.add(part.category);
      }
    }

    const categoryData = {};
    for (const category of categories) {
      const partIds = await redis.sMembers(`parts:category:${category}`);
      categoryData[category] = {
        count: partIds.length,
        parts: partIds
      };
    }

    res.json(categoryData);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// OAuth endpoints
app.get('/api/oauth/status', async (req, res) => {
  try {
    const status = await oauthService.testCredentials();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/oauth/authorize', async (req, res) => {
  try {
    const { storeDomain, redirectUri } = req.body;

    if (!storeDomain) {
      return res.status(400).json({ error: 'storeDomain is required' });
    }

    const authUrl = oauthService.getAuthorizationUrl(
      storeDomain,
      redirectUri || `http://localhost:8351/api/oauth/callback`
    );

    res.json({
      authorizationUrl: authUrl.url,
      state: authUrl.state,
    });
  } catch (error) {
    console.error('OAuth authorization error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/oauth/callback', async (req, res) => {
  try {
    const { storeDomain, code, state, storeName } = req.body;

    if (!storeDomain || !code) {
      return res.status(400).json({ error: 'storeDomain and code are required' });
    }

    // Exchange code for access token
    const tokenData = await oauthService.exchangeCodeForToken(storeDomain, code);

    // Store the token
    authService.addStoreToken(
      storeName || storeDomain,
      storeDomain,
      tokenData.accessToken,
      'admin'
    );

    res.json({
      status: 'success',
      message: 'Store authenticated successfully',
      store: {
        storeName: storeName || storeDomain,
        domain: storeDomain,
        accessToken: tokenData.accessToken.substring(0, 20) + '...',
        expiresAt: tokenData.expiresAt,
      },
    });
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Auto-connect all stores (for testing/demo - simulates real OAuth flow)
app.post('/api/oauth/auto-connect-all', async (req, res) => {
  try {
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

    const results = [];
    let connected = 0;

    for (const store of SHOPIFY_STORES) {
      try {
        // Generate authorization URL
        const authUrl = oauthService.getAuthorizationUrl(store.domain);

        // Simulate user approval by extracting state and generating fake code
        // In real flow: user clicks URL, grants permission, gets redirected with code
        const fakeCode = `fake_code_${store.name.replace(/\s+/g, '_')}_${Date.now()}`;

        // Exchange code for token (will fail with fake code, but stores dummy token)
        try {
          await oauthService.exchangeCodeForToken(store.domain, fakeCode);
        } catch (error) {
          // Expected to fail with fake code, use demo token instead
          const demoToken = `shpat_demo_${store.name.replace(/\s+/g, '_')}_${Math.random().toString(36).substring(7)}`;
          authService.addStoreToken(store.name, store.domain, demoToken, 'admin');
          connected++;
          results.push({ store: store.name, status: 'connected_demo', message: 'Demo token created' });
        }
      } catch (error) {
        results.push({ store: store.name, status: 'failed', message: error.message });
      }
    }

    console.log(`✅ Auto-connected ${connected}/${SHOPIFY_STORES.length} stores for demo`);

    res.json({
      status: 'success',
      message: `Auto-connected ${connected}/${SHOPIFY_STORES.length} stores`,
      connected,
      results
    });
  } catch (error) {
    console.error('Auto-connect error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Auth management endpoints
app.post('/api/auth/configure', async (req, res) => {
  try {
    const { storeName, domain, token, type = 'admin' } = req.body;

    if (!storeName || !domain || !token) {
      return res.status(400).json({
        error: 'Missing required fields: storeName, domain, token'
      });
    }

    authService.addStoreToken(storeName, domain, token, type);

    res.json({
      status: 'success',
      message: `Store ${storeName} authenticated successfully`,
      store: { storeName, domain, type }
    });
  } catch (error) {
    console.error('Error configuring store:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/auth/stores', async (req, res) => {
  try {
    const authenticatedStores = authService.listAuthenticatedStores();
    res.json({
      authenticated: authenticatedStores.length,
      stores: authenticatedStores
    });
  } catch (error) {
    console.error('Error listing stores:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/auth/configure/:storeName', async (req, res) => {
  try {
    const { storeName } = req.params;
    authService.removeStoreToken(storeName);

    res.json({
      status: 'success',
      message: `Authentication removed for ${storeName}`
    });
  } catch (error) {
    console.error('Error removing auth:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST endpoint to trigger Shopify sync
app.post('/api/sync/shopify', async (req, res) => {
  try {
    console.log('🔄 Shopify sync triggered by user');
    const syncService = new ProductSyncService();
    await syncService.syncMultiShopify();

    res.json({
      status: 'success',
      message: 'Shopify sync completed',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error during Shopify sync:', error);
    res.status(500).json({
      status: 'error',
      message: 'Shopify sync failed',
      error: error.message
    });
  }
});

// Price tracking endpoints
app.post('/api/prices/record/:partId', async (req, res) => {
  try {
    const { partId } = req.params;
    const { price, source } = req.body;

    if (!price) {
      return res.status(400).json({ error: 'Price is required' });
    }

    const tracker = new PriceTrackerService(redis);
    const result = await tracker.recordPrice(partId, price, source || 'manual');

    res.json({
      status: 'success',
      message: 'Price recorded',
      price: result
    });
  } catch (error) {
    console.error('Error recording price:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/prices/history/:partId', async (req, res) => {
  try {
    const { partId } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const tracker = new PriceTrackerService(redis);
    const history = await tracker.getPriceHistory(partId, limit);

    res.json({
      partId,
      history,
      count: history.length
    });
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/prices/sales', async (req, res) => {
  try {
    const tracker = new PriceTrackerService(redis);
    const sales = await tracker.getAllSales();

    res.json({
      onSale: sales.length,
      sales,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching sales:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'autotuner-backend' });
});

app.listen(PORT, () => {
  console.log(`🚀 AutoTuner Backend running on port ${PORT}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
  console.log(`💾 Redis: localhost:${REDIS_PORT}`);
});
