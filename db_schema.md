# Database Schema for PO Management System

## Tables

### 1. Vendors
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `name`: TEXT NOT NULL
- `contact`: TEXT NOT NULL
- `rating`: REAL DEFAULT 0.0

### 2. Products
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `name`: TEXT NOT NULL
- `sku`: TEXT UNIQUE NOT NULL
- `unit_price`: REAL NOT NULL
- `stock_level`: INTEGER DEFAULT 0
- `description`: TEXT

### 3. PurchaseOrders
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `reference_no`: TEXT UNIQUE NOT NULL
- `vendor_id`: INTEGER NOT NULL
- `total_amount`: REAL NOT NULL
- `status`: TEXT DEFAULT 'Pending' (Pending, Approved, Shipped, Delivered, Cancelled)
- `created_at`: DATETIME DEFAULT CURRENT_TIMESTAMP
- FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`id`)

### 4. POItems (Junction Table)
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `po_id`: INTEGER NOT NULL
- `product_id`: INTEGER NOT NULL
- `quantity`: INTEGER NOT NULL
- `unit_price`: REAL NOT NULL
- FOREIGN KEY (`po_id`) REFERENCES `purchase_orders` (`id`)
- FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)

## Business Logic
- **Calculate Total**: Sum of (quantity * unit_price) for all items in a PO, plus 5% tax.
