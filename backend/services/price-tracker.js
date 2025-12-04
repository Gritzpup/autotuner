/**
 * Price Tracker Service
 * Tracks price history and detects sales on parts
 * Stores prices in Redis for persistence
 */

import redis from 'redis';

class PriceTrackerService {
  constructor(redisClient) {
    this.redis = redisClient;
  }

  /**
   * Record a price for a part
   */
  async recordPrice(partId, price, source = 'manual') {
    const timestamp = new Date().toISOString();
    const priceEntry = {
      price: parseFloat(price),
      timestamp,
      source
    };

    // Store in Redis sorted set for history
    await this.redis.zAdd(
      `price:history:${partId}`,
      {
        score: Date.now(),
        value: JSON.stringify(priceEntry)
      }
    );

    // Store latest price
    await this.redis.hSet(`price:latest:${partId}`, {
      price: parseFloat(price),
      timestamp,
      source
    });

    return priceEntry;
  }

  /**
   * Get price history for a part
   */
  async getPriceHistory(partId, limit = 50) {
    try {
      const history = await this.redis.zRange(
        `price:history:${partId}`,
        0,
        -1
      );

      // Return most recent first
      return history.reverse().slice(0, limit).map(entry => {
        try {
          return JSON.parse(entry);
        } catch (e) {
          return { error: 'Could not parse entry', raw: entry };
        }
      });
    } catch (error) {
      console.error('Error getting price history:', error);
      return [];
    }
  }

  /**
   * Get latest price
   */
  async getLatestPrice(partId) {
    return await this.redis.hGetAll(`price:latest:${partId}`);
  }

  /**
   * Detect sales (price drops > 10%)
   */
  async detectSales(partId) {
    const history = await this.getPriceHistory(partId, 2);
    if (history.length < 2) return null;

    const current = parseFloat(history[0].price);
    const previous = parseFloat(history[1].price);
    const percentChange = ((previous - current) / previous) * 100;

    if (percentChange > 10) {
      return {
        onSale: true,
        percentOff: Math.round(percentChange),
        savings: (previous - current).toFixed(2),
        currentPrice: current,
        previousPrice: previous
      };
    }

    return { onSale: false };
  }

  /**
   * Get all parts with sales
   */
  async getAllSales() {
    const keys = await this.redis.keys('price:latest:*');
    const sales = [];

    for (const key of keys) {
      const partId = key.replace('price:latest:', '');
      const saleInfo = await this.detectSales(partId);
      if (saleInfo && saleInfo.onSale) {
        const latest = await this.getLatestPrice(partId);
        sales.push({
          partId,
          ...saleInfo,
          ...latest
        });
      }
    }

    return sales;
  }
}

export default PriceTrackerService;
