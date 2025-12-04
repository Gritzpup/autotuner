/**
 * Shopify Authentication Service
 * Handles store authentication and token management using Shopify CLI
 * Supports both Admin API and Storefront API access
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_FILE = path.join(__dirname, '../../.shopify-tokens.json');

/**
 * Store and retrieve Shopify store access tokens securely
 */
class ShopifyAuthService {
  constructor() {
    this.tokens = this.loadTokens();
  }

  /**
   * Load tokens from secure storage
   */
  loadTokens() {
    try {
      if (fs.existsSync(TOKENS_FILE)) {
        const data = fs.readFileSync(TOKENS_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.warn('⚠️  Could not load stored tokens:', error.message);
    }
    return {};
  }

  /**
   * Save tokens to secure storage
   */
  saveTokens() {
    try {
      // Set restrictive permissions (600 = rw-------)
      fs.writeFileSync(TOKENS_FILE, JSON.stringify(this.tokens, null, 2), {
        mode: 0o600,
        flag: 'w'
      });
      console.log('✅ Tokens saved securely');
    } catch (error) {
      console.error('❌ Error saving tokens:', error.message);
      throw error;
    }
  }

  /**
   * Add a store token manually (for testing or manual configuration)
   * Format: { domain: 'store.myshopify.com', token: 'shpat_xxxxx', type: 'admin' or 'storefront' }
   */
  addStoreToken(storeName, domain, token, type = 'admin') {
    this.tokens[storeName] = {
      domain,
      token,
      type,
      addedAt: new Date().toISOString(),
      expiresAt: null // Admin tokens don't expire, Storefront tokens might
    };
    this.saveTokens();
    console.log(`✅ Token added for ${storeName}`);
  }

  /**
   * Get token for a specific store
   */
  getStoreToken(storeName) {
    return this.tokens[storeName] || null;
  }

  /**
   * Get all stored tokens
   */
  getAllTokens() {
    return this.tokens;
  }

  /**
   * Remove a token
   */
  removeStoreToken(storeName) {
    delete this.tokens[storeName];
    this.saveTokens();
    console.log(`✅ Token removed for ${storeName}`);
  }

  /**
   * List all authenticated stores
   */
  listAuthenticatedStores() {
    return Object.entries(this.tokens).map(([name, config]) => ({
      name,
      domain: config.domain,
      type: config.type,
      addedAt: config.addedAt
    }));
  }

  /**
   * Check if a store is authenticated
   */
  isStoreAuthenticated(storeName) {
    return !!this.tokens[storeName]?.token;
  }
}

export default ShopifyAuthService;
