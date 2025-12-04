/**
 * Product Sync Service
 * Syncs products from external APIs to Redis database
 * Now with multi-store Shopify support and status tracking
 */

import redis from 'redis';
import {
  fetchAllShopifyStores,
  transformShopifyProduct,
  getStoreStatus,
  SHOPIFY_STORES
} from './shopify-multistore.js';
import {
  scrapeAllShopifyStores,
  transformScrapedProduct,
  SHOPIFY_STORES as SCRAPE_STORES
} from './shopify-scraper.js';

class ProductSyncService {
  constructor() {
    this.redisClient = null;
  }

  async connect() {
    if (this.redisClient) return;

    this.redisClient = redis.createClient({
      host: 'localhost',
      port: 8352
    });

    await this.redisClient.connect();
    console.log('✅ Product sync service connected to Redis');
  }

  async disconnect() {
    if (this.redisClient) {
      await this.redisClient.quit();
      this.redisClient = null;
    }
  }

  /**
   * Sync all products from multiple Shopify stores
   */
  async syncMultiShopify() {
    await this.connect();

    console.log('\n🛍️  Starting Multi-Store Shopify sync...\n');

    try {
      // Fetch from all Shopify stores
      const storeResults = await fetchAllShopifyStores();

      const allProducts = [];
      const storeStatus = [];
      let totalProducts = 0;

      for (const result of storeResults) {
        const status = getStoreStatus(result);
        const productCount = result.products.length;
        totalProducts += productCount;

        storeStatus.push({
          store: result.store,
          domain: result.domain,
          status: result.status,
          message: result.message || 'OK',
          productCount,
          statusIcon: status.icon,
        });

        if (result.status === 'OK') {
          // Transform and prepare products
          for (const shopifyProduct of result.products) {
            const transformed = transformShopifyProduct(
              shopifyProduct,
              result.store,
              result.domain
            );
            allProducts.push(transformed);
          }
        }
      }

      // Store products
      let successCount = 0;
      let errorCount = 0;

      for (const product of allProducts) {
        try {
          await this.storeProduct(product);
          successCount++;
        } catch (error) {
          console.error(`❌ Failed to store ${product.name}:`, error.message);
          errorCount++;
        }
      }

      // Store store status in Redis
      await this.storeStoreStatus(storeStatus);

      console.log(`\n✅ Multi-Store Sync Complete!`);
      console.log(`   - Connected Stores: ${storeStatus.filter(s => s.status === 'OK').length}/${SHOPIFY_STORES.length}`);
      console.log(`   - Total Products: ${totalProducts}`);
      console.log(`   - Stored: ${successCount}, Errors: ${errorCount}`);

      // Update metadata
      await this.updateSyncMetadata({
        lastSync: new Date().toISOString(),
        totalProducts: successCount,
        totalStores: storeStatus.length,
        activeStores: storeStatus.filter(s => s.status === 'OK').length,
        source: 'shopify-multistore'
      });

      return {
        success: true,
        count: successCount,
        errors: errorCount,
        totalProducts,
        storeStatus,
        products: allProducts
      };
    } catch (error) {
      console.error('❌ Sync failed:', error);
      throw error;
    }
  }

  /**
   * Store store status for dashboard
   */
  async storeStoreStatus(statusList) {
    for (const status of statusList) {
      const storeKey = `store:${status.store}`;
      const flatStatus = Object.entries(status).flatMap(([key, value]) =>
        [key, String(value)]
      );
      await this.redisClient.hSet(storeKey, flatStatus);
      await this.redisClient.sAdd('stores:all', status.store);
    }
  }

  /**
   * Get all store statuses
   */
  async getStoreStatusList() {
    const stores = await this.redisClient.sMembers('stores:all');
    const statuses = [];

    for (const store of stores) {
      const status = await this.redisClient.hGetAll(`store:${store}`);
      statuses.push(status);
    }

    return statuses;
  }

  /**
   * Store a single product in Redis
   */
  async storeProduct(product) {
    const partKey = `part:${product.id}`;

    // Convert product to flat key-value pairs for Redis hash
    const flatPart = Object.entries(product).flatMap(([key, value]) => {
      // Handle arrays and objects
      if (Array.isArray(value)) {
        return [key, JSON.stringify(value)];
      } else if (typeof value === 'object' && value !== null) {
        return [key, JSON.stringify(value)];
      } else {
        return [key, String(value)];
      }
    });

    // Store in Redis hash
    await this.redisClient.hSet(partKey, flatPart);

    // Add to category index
    await this.redisClient.sAdd(`category:${product.category}`, product.id);

    // Add to all parts index
    await this.redisClient.sAdd('parts:all', product.id);

    // Add to manufacturer index
    await this.redisClient.sAdd(`manufacturer:${product.manufacturer}`, product.id);
  }

  /**
   * Update sync metadata
   */
  async updateSyncMetadata(metadata) {
    const flatMetadata = Object.entries(metadata).flatMap(([key, value]) =>
      [key, String(value)]
    );
    await this.redisClient.hSet('sync:metadata', flatMetadata);
  }

  /**
   * Get sync status
   */
  async getSyncStatus() {
    await this.connect();

    try {
      const metadata = await this.redisClient.hGetAll('sync:metadata');
      const totalParts = await this.redisClient.sCard('parts:all');

      return {
        ...metadata,
        totalPartsInDB: totalParts
      };
    } catch (error) {
      console.error('Error getting sync status:', error);
      return null;
    }
  }

  /**
   * Clear all products from database
   */
  async clearAllProducts() {
    await this.connect();

    console.log('🗑️  Clearing all products from database...');

    try {
      // Get all part IDs
      const partIds = await this.redisClient.sMembers('parts:all');

      // Delete all part hashes
      for (const partId of partIds) {
        await this.redisClient.del(`part:${partId}`);
      }

      // Delete all indexes
      const keys = await this.redisClient.keys('category:*');
      const mfgKeys = await this.redisClient.keys('manufacturer:*');

      for (const key of [...keys, ...mfgKeys, 'parts:all']) {
        await this.redisClient.del(key);
      }

      console.log(`✅ Cleared ${partIds.length} products`);
      return true;
    } catch (error) {
      console.error('Error clearing products:', error);
      throw error;
    }
  }
}

export default ProductSyncService;
