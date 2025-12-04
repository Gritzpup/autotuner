import { createClient } from 'redis';
import axios from 'axios';
import { config } from 'dotenv';

config();

const SPREADSHEET_ID = '1cqrgha8uDAkvgDXrUndr-Lo-tvQA6dc4yoXcXlqA144';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=0`;
const REDIS_PORT = process.env.REDIS_PORT || 8352;

// Redis client
const redis = createClient({
  socket: {
    host: 'localhost',
    port: REDIS_PORT
  }
});

redis.on('error', (err) => console.error('Redis Error:', err));

// Parse CSV line accounting for quoted fields
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

// Extract part name from URL
function getPartNameFromUrl(url) {
  try {
    // Extract the product slug from various URL patterns
    const patterns = [
      /\/products\/([^?\/]+)/,  // /products/part-name
      /\/product-page\/([^?\/]+)/, // /product-page/part-name
      /\/([^\/]+)_p_\d+\.php/, // part-name_p_12345.php
      /p\/([^?\/]+)/, // /p/part-code
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1]
          .replace(/-/g, ' ')
          .replace(/_/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
    }

    // Fallback: use domain name
    const domain = new URL(url).hostname.replace('www.', '').split('.')[0];
    return domain.charAt(0).toUpperCase() + domain.slice(1) + ' Part';
  } catch (e) {
    return 'Unknown Part';
  }
}

// Categorize part based on URL and name
function categorizePart(url, name) {
  const urlLower = url.toLowerCase();
  const nameLower = name.toLowerCase();

  if (urlLower.includes('downpipe') || urlLower.includes('cat') || nameLower.includes('downpipe')) {
    return { category: 'exhaust', subcategory: 'downpipe' };
  }
  if (urlLower.includes('boost') || nameLower.includes('boost') || nameLower.includes('bcs')) {
    return { category: 'turbo', subcategory: 'boost_control' };
  }
  if (urlLower.includes('gasket') || nameLower.includes('gasket')) {
    return { category: 'engine', subcategory: 'gasket' };
  }
  if (urlLower.includes('spark') || nameLower.includes('spark') || nameLower.includes('plug')) {
    return { category: 'engine', subcategory: 'ignition' };
  }
  if (urlLower.includes('block') || nameLower.includes('block')) {
    return { category: 'engine', subcategory: 'shortblock' };
  }
  if (urlLower.includes('shifter') || nameLower.includes('shifter') || urlLower.includes('shift')) {
    return { category: 'drivetrain', subcategory: 'shifter' };
  }
  if (urlLower.includes('head-stud') || nameLower.includes('head stud')) {
    return { category: 'engine', subcategory: 'fasteners' };
  }
  if (urlLower.includes('clutch') || nameLower.includes('clutch')) {
    return { category: 'drivetrain', subcategory: 'clutch' };
  }
  if (urlLower.includes('stereo') || urlLower.includes('radio') || nameLower.includes('stereo')) {
    return { category: 'interior', subcategory: 'audio' };
  }
  if (urlLower.includes('radiator') || nameLower.includes('radiator')) {
    return { category: 'cooling', subcategory: 'radiator' };
  }
  if (urlLower.includes('knob') || nameLower.includes('knob')) {
    return { category: 'interior', subcategory: 'shifter' };
  }
  if (urlLower.includes('license') || nameLower.includes('license')) {
    return { category: 'exterior', subcategory: 'accessories' };
  }
  if (urlLower.includes('driveshaft') || nameLower.includes('driveshaft')) {
    return { category: 'drivetrain', subcategory: 'driveshaft' };
  }
  if (urlLower.includes('rumble') || urlLower.includes('exhaust')) {
    return { category: 'exhaust', subcategory: 'other' };
  }
  if (urlLower.includes('bpv') || urlLower.includes('bypass')) {
    return { category: 'turbo', subcategory: 'bypass_valve' };
  }
  if (urlLower.includes('pump') && urlLower.includes('delete')) {
    return { category: 'engine', subcategory: 'delete_kit' };
  }

  return { category: 'other', subcategory: 'misc' };
}

// Extract manufacturer from URL
function getManufacturerFromUrl(url) {
  const urlLower = url.toLowerCase();

  if (urlLower.includes('grimmspeed')) return 'Grimmspeed';
  if (urlLower.includes('cobb')) return 'COBB';
  if (urlLower.includes('invidia')) return 'Invidia';
  if (urlLower.includes('subimods')) return 'Subimods';
  if (urlLower.includes('subispeed')) return 'SubiSpeed';
  if (urlLower.includes('torquesolution')) return 'Torque Solution';
  if (urlLower.includes('arp')) return 'ARP';
  if (urlLower.includes('cometic')) return 'Cometic';
  if (urlLower.includes('tomioka')) return 'Tomioka Racing';
  if (urlLower.includes('competition') || urlLower.includes('cci')) return 'Competition Clutch';
  if (urlLower.includes('dasaita')) return 'Dasaita';
  if (urlLower.includes('wrxdaily')) return 'Driveshaft Shop';
  if (urlLower.includes('smy')) return 'SMY Performance';
  if (urlLower.includes('ngk')) return 'NGK';
  if (urlLower.includes('gch')) return 'GCH Long Block Racing';

  // Extract from domain
  try {
    const domain = new URL(url).hostname.replace('www.', '').split('.')[0];
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  } catch (e) {
    return 'Unknown';
  }
}

// Parse price string
function parsePrice(priceStr) {
  if (!priceStr || priceStr === '') return null;
  return parseFloat(priceStr.replace(/[$,]/g, ''));
}

async function importSpreadsheet() {
  console.log('🚀 Starting spreadsheet import...');
  console.log(`📥 Fetching from: ${CSV_URL}`);

  try {
    await redis.connect();
    console.log('✅ Connected to Redis');

    // Fetch CSV
    const response = await axios.get(CSV_URL);
    const csvData = response.data;

    // Parse CSV
    const lines = csvData.split('\n').filter(line => line.trim());
    console.log(`📄 Found ${lines.length} lines in CSV`);

    const parts = [];
    let skipped = 0;

    // Skip header rows (first 2 lines)
    for (let i = 2; i < lines.length; i++) {
      const row = parseCSVLine(lines[i]);

      const url = row[0]?.trim();
      const status = row[1]?.trim();
      const retailPrice = row[2]?.trim();
      const usedPrice = row[3]?.trim();

      // Skip if no URL
      if (!url || url === '') {
        skipped++;
        continue;
      }

      // Generate part details
      const name = getPartNameFromUrl(url);
      const { category, subcategory } = categorizePart(url, name);
      const manufacturer = getManufacturerFromUrl(url);

      const retail = parsePrice(retailPrice);
      const used = parsePrice(usedPrice);

      // Determine pricing
      let price = retail || 0;
      let discount = 0;
      let discountedPrice = price;

      if (used && retail && used < retail) {
        discount = Math.round(((retail - used) / retail) * 100);
        discountedPrice = used;
      }

      const id = `import-${Date.now()}-${i}`;

      const part = {
        id,
        name,
        category,
        subcategory,
        manufacturer,
        vehicle: '2008 Subaru WRX',
        price,
        discount,
        discountedPrice,
        powerGain: 0, // Will need to be manually set or scraped later
        torqueGain: 0,
        url,
        imageUrl: 'https://via.placeholder.com/300x200?text=' + encodeURIComponent(name),
        inStock: status === 'Installed',
        description: `${manufacturer} ${name}`,
        brand: manufacturer,
        partNumber: 'IMPORTED',
        status: status || 'Unknown'
      };

      parts.push(part);
    }

    console.log(`\n📦 Processed ${parts.length} parts`);
    console.log(`⏭️  Skipped ${skipped} empty rows`);

    // Store in Redis
    for (const part of parts) {
      const flatPart = Object.entries(part).flatMap(([key, value]) => [key, String(value)]);
      await redis.hSet(`part:${part.id}`, flatPart);
      await redis.sAdd('parts:all', part.id);
      await redis.sAdd(`parts:category:${part.category}`, part.id);
    }

    console.log('\n✅ Import complete!');
    console.log(`\n📊 Category breakdown:`);
    const categories = {};
    parts.forEach(p => {
      categories[p.category] = (categories[p.category] || 0) + 1;
    });
    Object.entries(categories).forEach(([cat, count]) => {
      console.log(`   ${cat}: ${count} parts`);
    });

    console.log(`\n💰 Price range: $${Math.min(...parts.map(p => p.price))} - $${Math.max(...parts.map(p => p.price))}`);

  } catch (error) {
    console.error('❌ Import failed:', error);
  } finally {
    await redis.disconnect();
  }
}

importSpreadsheet();
