# Spreadsheet Import Guide

## Quick Import

Your Google Sheet has been imported! 21 parts added from your spreadsheet.

To re-import or update:

```bash
cd backend
node import-spreadsheet.js
```

## Spreadsheet Format

The import script expects CSV with these columns:
1. **URL** - Product link (required)
2. **Status** - "Installed" or empty
3. **Retail/Paid** - Price like "$839.36"
4. **Used/Paid** - Discounted price (optional)

## What Gets Auto-Detected

The script automatically:
- ✅ Extracts part name from URL
- ✅ Detects category (engine, exhaust, turbo, etc.)
- ✅ Identifies manufacturer (Grimmspeed, COBB, Invidia, etc.)
- ✅ Calculates discount percentage
- ✅ Determines in-stock status

## Import Results

```
📦 Processed 21 parts
📊 Category breakdown:
   exhaust: 3 parts
   turbo: 3 parts
   engine: 6 parts
   drivetrain: 4 parts
   interior: 2 parts
   cooling: 1 parts
   exterior: 1 parts
   other: 1 parts
💰 Price range: $0 - $839.36
```

## Updating Your Sheet

To add more parts:
1. Add new rows to your Google Sheet
2. Format: URL, Status, Price, Used Price
3. Run `node import-spreadsheet.js` again

## Power Gains

Power/torque gains default to 0 for imported parts. To add performance specs:
- Update the part in Redis directly, OR
- Add power gain detection logic to `import-spreadsheet.js`

## Spreadsheet URL

Current: https://docs.google.com/spreadsheets/d/1cqrgha8uDAkvgDXrUndr-Lo-tvQA6dc4yoXcXlqA144

To change the spreadsheet, edit `SPREADSHEET_ID` in `import-spreadsheet.js`.
