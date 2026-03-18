import express from "express";
import { createServer as createViteServer } from "vite";
import sqlite3 from "sqlite3";
import path from "path";
import cors from "cors";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // Database setup
  const db = new sqlite3.Database("po_system.db");

  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      rating REAL DEFAULT 0.0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      unit_price REAL NOT NULL,
      stock_level INTEGER DEFAULT 0,
      description TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_no TEXT UNIQUE NOT NULL,
      vendor_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vendor_id) REFERENCES vendors (id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS po_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      FOREIGN KEY (po_id) REFERENCES purchase_orders (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
    )`);

    // Seed initial data if empty
    db.get("SELECT COUNT(*) as count FROM vendors", (err, row: any) => {
      if (row.count === 0) {
        db.run("INSERT INTO vendors (name, contact, rating) VALUES ('Global Supplies', 'contact@globalsupplies.com', 4.5)");
        db.run("INSERT INTO vendors (name, contact, rating) VALUES ('Tech Parts Inc', 'sales@techparts.com', 4.8)");
      }
    });

    db.get("SELECT COUNT(*) as count FROM products", (err, row: any) => {
      if (row.count === 0) {
        db.run("INSERT INTO products (name, sku, unit_price, stock_level) VALUES ('Laptop Pro', 'LPT-001', 1200.00, 50)");
        db.run("INSERT INTO products (name, sku, unit_price, stock_level) VALUES ('Wireless Mouse', 'MS-002', 25.00, 200)");
        db.run("INSERT INTO products (name, sku, unit_price, stock_level) VALUES ('Mechanical Keyboard', 'KB-003', 85.00, 100)");
      }
    });
  });

  // API Routes
  app.get("/api/vendors", (req, res) => {
    db.all("SELECT * FROM vendors", (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    });
  });

  app.get("/api/products", (req, res) => {
    db.all("SELECT * FROM products", (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    });
  });

  app.get("/api/purchase-orders", (req, res) => {
    const query = `
      SELECT po.*, v.name as vendor_name 
      FROM purchase_orders po 
      JOIN vendors v ON po.vendor_id = v.id
      ORDER BY po.created_at DESC
    `;
    db.all(query, (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    });
  });

  app.post("/api/purchase-orders", (req, res) => {
    const { vendor_id, items } = req.body;
    if (!vendor_id || !items || !items.length) {
      return res.status(400).json({ error: "Invalid PO data" });
    }

    const reference_no = `PO-${Date.now()}`;
    let subtotal = 0;
    items.forEach((item: any) => {
      subtotal += item.quantity * item.unit_price;
    });

    const tax = subtotal * 0.05;
    const total_amount = subtotal + tax;

    db.run(
      "INSERT INTO purchase_orders (reference_no, vendor_id, total_amount) VALUES (?, ?, ?)",
      [reference_no, vendor_id, total_amount],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        const po_id = this.lastID;

        const stmt = db.prepare("INSERT INTO po_items (po_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)");
        items.forEach((item: any) => {
          stmt.run(po_id, item.product_id, item.quantity, item.unit_price);
        });
        stmt.finalize();

        res.json({ id: po_id, reference_no, total_amount });
      }
    );
  });

  // Auth Routes
  app.post("/api/auth/google", async (req, res) => {
    const { token } = req.body;
    try {
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload) throw new Error("Invalid payload");

      const userToken = jwt.sign(
        { userId: payload.sub, email: payload.email, name: payload.name },
        JWT_SECRET,
        { expiresIn: "1h" }
      );
      res.json({ token: userToken, user: { name: payload.name, email: payload.email } });
    } catch (error) {
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
