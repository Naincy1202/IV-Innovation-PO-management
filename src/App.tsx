import React, { useState, useEffect } from "react";
import { Plus, Trash2, Calculator, Sparkles, CheckCircle2, Clock, Package, Users, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI } from "@google/genai";

// --- Types ---
interface Vendor {
  id: number;
  name: string;
  contact: string;
  rating: number;
}

interface Product {
  id: number;
  name: string;
  sku: string;
  unit_price: number;
  stock_level: number;
  description?: string;
}

interface POItem {
  product_id: number;
  quantity: number;
  unit_price: number;
}

interface PurchaseOrder {
  id: number;
  reference_no: string;
  vendor_id: number;
  vendor_name: string;
  total_amount: number;
  status: string;
  created_at: string;
}

// --- Components ---

const Dashboard = ({ orders }: { orders: PurchaseOrder[] }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-2xl font-bold text-slate-800">Purchase Orders</h2>
    </div>
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50 border-bottom border-slate-200">
          <tr>
            <th className="p-4 font-semibold text-slate-600">Ref No</th>
            <th className="p-4 font-semibold text-slate-600">Vendor</th>
            <th className="p-4 font-semibold text-slate-600">Total Amount</th>
            <th className="p-4 font-semibold text-slate-600">Status</th>
            <th className="p-4 font-semibold text-slate-600">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-slate-50 transition-colors">
              <td className="p-4 font-mono text-sm text-indigo-600">{order.reference_no}</td>
              <td className="p-4 text-slate-700">{order.vendor_name}</td>
              <td className="p-4 font-medium text-slate-900">${order.total_amount.toFixed(2)}</td>
              <td className="p-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  order.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 
                  order.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 
                  'bg-slate-100 text-slate-700'
                }`}>
                  {order.status}
                </span>
              </td>
              <td className="p-4 text-slate-500 text-sm">
                {new Date(order.created_at).toLocaleDateString()}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={5} className="p-8 text-center text-slate-400 italic">No purchase orders found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

const CreatePOForm = ({ vendors, products, onSuccess }: { vendors: Vendor[], products: Product[], onSuccess: () => void }) => {
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [items, setItems] = useState<POItem[]>([{ product_id: 0, quantity: 1, unit_price: 0 }]);
  const [aiDescriptions, setAiDescriptions] = useState<Record<number, string>>({});
  const [isGenerating, setIsGenerating] = useState<Record<number, boolean>>({});

  const addItem = () => setItems([...items, { product_id: 0, quantity: 1, unit_price: 0 }]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));

  const updateItem = (index: number, field: keyof POItem, value: number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    if (field === 'product_id') {
      const product = products.find(p => p.id === value);
      if (product) {
        newItems[index].unit_price = product.unit_price;
      }
    }
    setItems(newItems);
  };

  const calculateSubtotal = () => items.reduce((acc, item) => acc + (item.quantity * item.unit_price), 0);
  const subtotal = calculateSubtotal();
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  const generateDescription = async (productId: number, index: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    setIsGenerating({ ...isGenerating, [index]: true });
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a professional 2-sentence marketing description for a product named "${product.name}" with SKU "${product.sku}".`,
      });
      setAiDescriptions({ ...aiDescriptions, [index]: response.text || "" });
    } catch (error) {
      console.error("AI Generation failed", error);
    } finally {
      setIsGenerating({ ...isGenerating, [index]: false });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor || items.some(item => item.product_id === 0)) {
      alert("Please select a vendor and products for all rows.");
      return;
    }

    try {
      const res = await fetch("/api/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendor_id: parseInt(selectedVendor), items }),
      });
      if (res.ok) {
        onSuccess();
      }
    } catch (error) {
      console.error("Failed to create PO", error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700 uppercase tracking-wider">Vendor</label>
          <select 
            value={selectedVendor} 
            onChange={(e) => setSelectedVendor(e.target.value)}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            required
          >
            <option value="">Select a Vendor</option>
            {vendors.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.rating}★)</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-500" />
            Order Items
          </h3>
          <button 
            type="button" 
            onClick={addItem}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors font-medium text-sm"
          >
            <Plus className="w-4 h-4" /> Add Row
          </button>
        </div>

        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Product</label>
                    <div className="flex gap-2">
                      <select 
                        value={item.product_id}
                        onChange={(e) => updateItem(index, 'product_id', parseInt(e.target.value))}
                        className="flex-1 p-2 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      >
                        <option value="0">Select Product</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} (${p.unit_price})</option>
                        ))}
                      </select>
                      <button 
                        type="button"
                        onClick={() => generateDescription(item.product_id, index)}
                        disabled={item.product_id === 0 || isGenerating[index]}
                        className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-indigo-500 disabled:opacity-50 transition-all shadow-sm"
                        title="Generate AI Description"
                      >
                        <Sparkles className={`w-5 h-5 ${isGenerating[index] ? 'animate-pulse' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Quantity</label>
                    <input 
                      type="number" 
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase">Price</label>
                      <div className="p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 font-medium">
                        ${(item.quantity * item.unit_price).toFixed(2)}
                      </div>
                    </div>
                    {items.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeItem(index)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors mt-6"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
                {aiDescriptions[index] && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="text-sm text-slate-600 italic bg-white p-3 rounded-lg border border-indigo-100"
                  >
                    <span className="font-bold text-indigo-500 not-italic mr-2">AI:</span>
                    {aiDescriptions[index]}
                  </motion.div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex gap-8">
          <div className="text-center">
            <p className="text-xs font-bold text-slate-400 uppercase">Subtotal</p>
            <p className="text-xl font-semibold text-slate-700">${subtotal.toFixed(2)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-slate-400 uppercase">Tax (5%)</p>
            <p className="text-xl font-semibold text-slate-700">${tax.toFixed(2)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-indigo-400 uppercase">Total</p>
            <p className="text-3xl font-black text-indigo-600">${total.toFixed(2)}</p>
          </div>
        </div>
        <button 
          type="submit"
          className="w-full md:w-auto px-10 py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-6 h-6" /> Create Purchase Order
        </button>
      </div>
    </form>
  );
};

export default function App() {
  const [view, setView] = useState<'dashboard' | 'create'>('dashboard');
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [poRes, vRes, pRes] = await Promise.all([
        fetch("/api/purchase-orders"),
        fetch("/api/vendors"),
        fetch("/api/products")
      ]);
      const [poData, vData, pData] = await Promise.all([
        poRes.json(),
        vRes.json(),
        pRes.json()
      ]);
      setOrders(poData);
      setVendors(vData);
      setProducts(pData);
    } catch (error) {
      console.error("Data fetch failed", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
                <Calculator className="text-white w-6 h-6" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-slate-800">
                IV <span className="text-indigo-600">INNOVATIONS</span>
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setView('dashboard')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${view === 'dashboard' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Dashboard
              </button>
              <button 
                onClick={() => setView('create')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${view === 'create' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
              >
                New PO
              </button>
              <div className="h-6 w-px bg-slate-200 mx-2" />
              <button className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 font-medium animate-pulse">Loading system data...</p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {view === 'dashboard' ? (
              <Dashboard orders={orders} />
            ) : (
              <div className="max-w-4xl mx-auto">
                <div className="mb-8 flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-black text-slate-800">Create Purchase Order</h2>
                    <p className="text-slate-500 mt-1">Fill in the details below to generate a new PO.</p>
                  </div>
                  <button 
                    onClick={() => setView('dashboard')}
                    className="text-slate-400 hover:text-slate-600 font-medium flex items-center gap-1"
                  >
                    <Clock className="w-4 h-4" /> View History
                  </button>
                </div>
                <CreatePOForm 
                  vendors={vendors} 
                  products={products} 
                  onSuccess={() => {
                    fetchData();
                    setView('dashboard');
                  }} 
                />
              </div>
            )}
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-200 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 text-slate-400">
            <Users className="w-4 h-4" />
            <span className="text-sm font-medium">PO Management System v1.0</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="text-sm font-bold text-slate-400 hover:text-indigo-500 transition-colors">Documentation</a>
            <a href="#" className="text-sm font-bold text-slate-400 hover:text-indigo-500 transition-colors">Support</a>
            <a href="#" className="text-sm font-bold text-slate-400 hover:text-indigo-500 transition-colors">Security</a>
          </div>
          <p className="text-sm text-slate-400">© 2026 IV Innovations Private Limited</p>
        </div>
      </footer>
    </div>
  );
}
