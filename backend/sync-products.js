#!/usr/bin/env node

/**
 * Product Sync CLI Tool
 * Syncs products from multiple Shopify stores to Redis
 *
 * Usage:
 *   node sync-products.js           # Sync all Shopify stores
 *   node sync-products.js --clear   # Clear database first
 *   node sync-products.js --status  # Show store sync status
 */

import ProductSyncService from './services/product-sync.js';

async function main() {
  const args = process.argv.slice(2);
  const syncService = new ProductSyncService();

  try {
    if (args.includes('--status')) {
      // Show sync status
      const status = await syncService.getSyncStatus();
      console.log('\n📊 Sync Status:');
      console.log(JSON.stringify(status, null, 2));
      process.exit(0);
    }

    if (args.includes('--clear')) {
      // Clear database
      await syncService.clearAllProducts();
    }

    // Perform sync
    console.log('🚀 AutoTuner Multi-Store Shopify Sync');
    console.log('=====================================\n');

    const result = await syncService.syncMultiShopify();

    if (result.success) {
      console.log('\n✨ Sync Complete!\n');

      console.log('📊 Store Status:');
      console.log('─'.repeat(70));
      for (const store of result.storeStatus) {
        const icon = store.statusIcon;
        const status = store.status.padEnd(12);
        console.log(`${icon} ${store.store.padEnd(25)} ${status} ${store.productCount} products`);
      }
      console.log('─'.repeat(70));

      console.log(`\n📦 Product Breakdown by Category:`);
      const byCategory = {};
      for (const product of result.products) {
        if (!byCategory[product.category]) {
          byCategory[product.category] = [];
        }
        byCategory[product.category].push(product);
      }

      for (const [category, products] of Object.entries(byCategory).sort()) {
        console.log(`   ${category}: ${products.length} parts`);
      }

      if (result.products.length > 0) {
        const prices = result.products.map(p => p.discountedPrice);
        const onSale = result.products.filter(p => p.discount > 0);

        console.log(`\n💰 Pricing:`);
        console.log(`   Range: $${Math.min(...prices).toFixed(2)} - $${Math.max(...prices).toFixed(2)}`);
        console.log(`   On Sale: ${onSale.length} products (${((onSale.length / result.products.length) * 100).toFixed(1)}%)`);

        const totalValue = result.products.reduce((sum, p) => sum + p.discountedPrice, 0);
        const potentialSavings = result.products.reduce((sum, p) => sum + (p.price - p.discountedPrice), 0);
        console.log(`   Total Catalog Value: $${totalValue.toFixed(2)}`);
        console.log(`   Total Savings Available: $${potentialSavings.toFixed(2)}`);
      }

      process.exit(0);
    } else {
      console.error('\n❌ Sync failed');
      process.exit(1);
    }
  } catch (error) {
    console.error('\n💥 Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await syncService.disconnect();
  }
}

main();
