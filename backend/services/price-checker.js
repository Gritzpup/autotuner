/**
 * Price Checker Service
 * Fetches current prices from parts URLs and detects sales
 */

class PriceCheckerService {
  constructor() {
    this.priceHistory = new Map(); // Track price history for detecting sales
  }

  /**
   * Fetch current price from a product URL
   */
  async getPriceFromUrl(url) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) {
        return { error: 'Failed to fetch page', status: response.status };
      }

      const html = await response.text();

      // Try different price extraction patterns
      const pricePatterns = [
        // Shopify stores
        /[\$]?(\d+\.?\d{0,2})\s*<\/span>\s*<span[^>]*class="[^"]*price[^"]*"/gi,
        /"price":"(\d+\.?\d{0,2})"/gi,
        /\$(\d+\.?\d{0,2})/gi,
        // General HTML
        /<span[^>]*price[^>]*>.*?\$(\d+\.?\d{0,2})/gi,
      ];

      for (const pattern of pricePatterns) {
        const match = html.match(pattern);
        if (match) {
          const price = parseFloat(match[match.length - 1]);
          if (!isNaN(price) && price > 0) {
            return { price, found: true };
          }
        }
      }

      return { error: 'Could not parse price from page', found: false };
    } catch (error) {
      return { error: error.message, found: false };
    }
  }

  /**
   * Check if price has changed (sale detection)
   */
  checkForSale(partId, currentPrice, previousPrice) {
    if (!previousPrice) return { onSale: false, percentOff: 0 };

    const percentChange = ((previousPrice - currentPrice) / previousPrice) * 100;
    const onSale = percentChange > 5; // Mark as sale if >5% discount

    return {
      onSale,
      percentOff: Math.round(percentChange),
      savings: (previousPrice - currentPrice).toFixed(2)
    };
  }

  /**
   * Update price history
   */
  recordPrice(partId, price) {
    if (!this.priceHistory.has(partId)) {
      this.priceHistory.set(partId, []);
    }
    this.priceHistory.get(partId).push({
      price,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Get price history for a part
   */
  getPriceHistory(partId) {
    return this.priceHistory.get(partId) || [];
  }
}

export default PriceCheckerService;
