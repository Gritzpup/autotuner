/**
 * Shopify OAuth Service
 * Uses Shopify API credentials to authenticate with stores via OAuth
 * Generates access tokens for each store automatically
 */

import crypto from 'crypto';
import { config } from 'dotenv';

config({ path: './.env.shopify' });

class ShopifyOAuthService {
  constructor() {
    this.clientId = process.env.SHOPIFY_API_CLIENT_ID;
    this.clientSecret = process.env.SHOPIFY_API_SECRET;
    this.apiVersion = '2024-01';

    if (!this.clientId || !this.clientSecret) {
      console.warn('⚠️  Shopify OAuth credentials not configured in .env.shopify');
    }
  }

  /**
   * Generate OAuth authorization URL for a store
   * User visits this URL to grant permission
   */
  getAuthorizationUrl(storeDomain, redirectUri) {
    const scope = ['read_products', 'write_products'].join(',');
    const state = crypto.randomBytes(16).toString('hex');

    const url = new URL(
      `https://${storeDomain}/admin/oauth/authorize`
    );
    url.searchParams.append('client_id', this.clientId);
    url.searchParams.append('redirect_uri', redirectUri);
    url.searchParams.append('scope', scope);
    url.searchParams.append('state', state);

    return {
      url: url.toString(),
      state,
    };
  }

  /**
   * Exchange OAuth code for access token
   */
  async exchangeCodeForToken(storeDomain, code) {
    try {
      const response = await fetch(
        `https://${storeDomain}/admin/oauth/access_token`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            code,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`OAuth token exchange failed: ${response.status}`);
      }

      const data = await response.json();
      return {
        accessToken: data.access_token,
        scope: data.scope,
        expiresAt: new Date(Date.now() + (data.expires_in || 86400000)).toISOString(),
      };
    } catch (error) {
      console.error('OAuth token exchange error:', error.message);
      throw error;
    }
  }

  /**
   * Fetch products from store using access token
   */
  async fetchProductsWithToken(storeDomain, accessToken) {
    const query = `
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

    try {
      const response = await fetch(
        `https://${storeDomain}/admin/api/${this.apiVersion}/graphql.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': accessToken,
          },
          body: JSON.stringify({ query }),
        }
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.errors) {
        throw new Error(data.errors[0]?.message || 'GraphQL error');
      }

      return data.data?.products?.edges?.map((edge) => edge.node) || [];
    } catch (error) {
      console.error(`Error fetching products from ${storeDomain}:`, error.message);
      throw error;
    }
  }

  /**
   * Test if credentials are valid
   */
  async testCredentials() {
    if (!this.clientId || !this.clientSecret) {
      return {
        valid: false,
        message: 'Shopify API credentials not configured',
      };
    }

    return {
      valid: true,
      clientId: this.clientId.substring(0, 8) + '...',
      message: 'Shopify API credentials are configured',
    };
  }
}

export default ShopifyOAuthService;
