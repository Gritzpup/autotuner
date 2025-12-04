# 🏎️ AutoTuner - 2008 WRX Build Planner

Fast & Furious style build planner for your 2008 Subaru WRX. Track parts, calculate power gains, and plan your perfect build!

## 🚀 Quick Start

The AutoTuner services are configured in Tilt and will auto-start when you run `tilt up`.

**Access the app:**
- **Frontend**: http://localhost:8350
- **Backend API**: http://localhost:8351/api
- **Redis**: localhost:8352

## ✨ Features

- 🚗 **3D WRX Model** - Interactive 3D Subaru WRX with glowing part location highlights
- ⚡ **Power Calculator** - See estimated HP and torque gains from bolt-ons
- 💰 **Live Pricing** - Real-time pricing and discount tracking
- 🎬 **Auto-Showcase Mode** - Parts automatically cycle every 4 seconds like a digital showroom
- 🔧 **Part Categories** - 14 categories: engine, exhaust, turbo, intake, cooling, fuel, suspension, wheels, brakes, tuning, drivetrain, interior, exterior
- 📦 **31+ Parts Database** - Imported from Google Sheets with pricing and discounts
- 💾 **Redis Database** - Fast, persistent part storage
- 🌐 **API Integration** - Ready for Shopify/BigCommerce API integrations

## 🎨 UI Style

Fast & Furious 1 inspired design with:
- Neon orange/red glow effects
- Orbitron font for headers
- Racing-themed animations
- Dark theme with accent colors

## 📂 Project Structure

```
autotuner/
├── backend/          # Express.js API server (port 8351)
│   ├── server.js     # Main API with Redis integration
│   └── package.json
├── frontend/         # Svelte frontend (port 8350)
│   ├── src/
│   │   ├── App.svelte    # Main component
│   │   └── main.js
│   ├── index.html
│   └── package.json
└── Tiltfile          # Development orchestration
```

## 🔌 API Endpoints

### Parts
- `GET /api/parts` - Get all parts
- `GET /api/parts/:id` - Get single part
- `GET /api/parts/category/:category` - Get parts by category

### Build Calculator
- `POST /api/build/calculate` - Calculate build stats with estimated power

### Health
- `GET /health` - Service health check

## 💪 Base 2008 WRX Specs

- **Power**: 224 HP
- **Torque**: 226 lb-ft

## 🎨 3D Showcase Mode

The AutoTuner now features a **3D virtual WRX model** (like the Fast & Furious movies!) that:
- Automatically rotates to show different angles
- **Highlights parts** with glowing markers that pulse and glow
- Zooms to the specific location when showing each part
- Built with Three.js for smooth WebGL rendering
- Runs at 60 FPS with realistic lighting and shadows

### Part Highlighting System
Each part category glows on the 3D model:
- **Engine** - Glows at the hood/engine bay
- **Exhaust** - Glows at the rear exhaust tips
- **Turbo** - Glows at turbo location
- **Wheels** - Glows at wheel positions
- **Brakes** - Glows at brake disc locations
- ...and 9 more categories!

## 📊 Spreadsheet Import

Your Google Sheet has been imported! **31 total parts** in the database.

To re-import or update:
```bash
cd backend
node import-spreadsheet.js
```

See `backend/IMPORT.md` for full import documentation.

## 🎯 Current Features

- [x] ✅ 3D WRX model with part highlighting (Fast & Furious style!)
- [x] ✅ Auto-rotating showcase display
- [x] ✅ Spreadsheet import for bulk parts
- [x] ✅ Real pricing and discount tracking
- [x] ✅ Power/torque gain calculations
- [x] ✅ 31 parts imported from Google Sheets

## 🔜 Future Features

- [ ] Web scraping for live price updates
- [ ] Shopify/BigCommerce API integrations (Grimmspeed, Subimods, IAG Performance)
- [ ] Multiple vehicle support (STI, BRZ, etc.)
- [ ] Save/load custom builds
- [ ] Share builds via URL
- [ ] Dyno chart visualization
- [ ] Part compatibility checker
- [ ] User accounts and build gallery

## 🧪 Development

Backend is running on port 8351, Frontend on 8350, Redis on 8352.

Check logs with:
```bash
tilt logs autotuner-backend
tilt logs autotuner-frontend
```

---

Built with 🔧 for WRX enthusiasts
