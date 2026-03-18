# IV Innovations - Purchase Order (PO) Management System

## Overview
This is a comprehensive micro-service for managing Purchase Orders, built with a Node.js/Express backend and a React/Tailwind frontend. It features a SQL-based database (SQLite), dynamic form handling, and Generative AI integration for product descriptions.

## Tech Stack
- **Frontend**: React 19, Tailwind CSS 4, Lucide Icons, Motion (Framer Motion).
- **Backend**: Node.js, Express, SQLite3.
- **AI**: Google Gemini API (@google/genai).
- **Auth**: Google OAuth with JWT (Ready for configuration).

## Database Design
The system uses a relational schema with the following tables:
- **Vendors**: Stores vendor names, contact info, and ratings.
- **Products**: Stores product details, SKUs, pricing, and stock levels.
- **PurchaseOrders**: Stores PO metadata (Reference No, Vendor, Total, Status).
- **POItems**: A junction table linking POs to multiple products with specific quantities and prices.

### Business Logic
- **Total Calculation**: The system automatically calculates the subtotal for all items, applies a **5% tax**, and stores the final total in the `purchase_orders` table.
- **Dynamic Rows**: The frontend allows users to add/remove product rows dynamically before submission.

## AI Feature: "Auto-Description"
Next to each product in the PO creation form, there is a "Sparkle" icon. Clicking this sends the product name and SKU to the Gemini AI model to generate a professional 2-sentence marketing description.

## How to Run
1. **Install Dependencies**: `npm install`
2. **Set Environment Variables**: Ensure `GEMINI_API_KEY` is set in your environment or `.env`.
3. **Start Development Server**: `npm run dev`
4. **Access the App**: Open `http://localhost:3000` in your browser.

## Project Structure
- `server.ts`: Express backend and SQLite initialization.
- `src/App.tsx`: Main React application containing the Dashboard and PO Form.
- `db_schema.md`: Detailed SQL schema documentation.
- `po_system.db`: SQLite database file (generated on first run).

---
*Developed for IV Innovations Private Limited Assignment.*
