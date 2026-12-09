import React, { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const el = React.createElement;
const renderBanner = (p) => {
  const bgMap = { Apparel: "linear-gradient(135deg, #1e3a8a, #3b82f6)", Outerwear: "linear-gradient(135deg, #0f172a, #334155)", Footwear: "linear-gradient(135deg, #065f46, #10b981)", Electronics: "linear-gradient(135deg, #4c1d95, #8b5cf6)" };
  if (p.image_url && p.image_url.length > 35 && !p.image_url.includes("unsplash") && !p.image_url.includes("placehold")) {
    return el("img", { src: p.image_url, alt: p.name, style: styles.prodImg });
  }
  return el("div", { style: { height: 170, background: bgMap[p.category] || "linear-gradient(135deg, #1e293b, #475569)", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: 16, textAlign: "center" } },
    el("span", { style: { fontSize: 11, textTransform: "uppercase", letterSpacing: 1.5, opacity: 0.85, marginBottom: 6 } }, p.category),
    el("strong", { style: { fontSize: 18, lineHeight: 1.3 } }, p.name)
  );
};


export default function App() {
  const [token, setToken] = useState(localStorage.getItem("shop_token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("shop_user") || "null"));
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", role: "customer" });
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("store");
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState("");
  const [orders, setOrders] = useState([]);
  const [prodForm, setProdForm] = useState({ name: "", category: "Apparel", price: "", stock: 10, image_url: "", description: "" });

  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + token };

  const fetchProducts = async () => {
    try {
      const res = await fetch(API_URL + "/products");
      const d = await res.json(); if (Array.isArray(d)) setProducts(d); else setError(d.error || "Failed to load products");
    } catch (err) {
      setError("Cannot connect to backend.");
    }
  };

  const fetchOrders = async () => {
    if (!token) return;
    const res = await fetch(API_URL + "/orders", { headers });
    if (res.status === 401) return handleLogout();
    const d = await res.json(); if (Array.isArray(d)) setOrders(d);
  };

  useEffect(() => { fetchProducts(); }, []);
  useEffect(() => { fetchOrders(); }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault(); setError("");
    try {
      const res = await fetch(API_URL + (isRegister ? "/auth/register" : "/auth/login"), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(authForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auth failed");
      if (isRegister) { setIsRegister(false); alert("Registered! Please log in."); }
      else {
        localStorage.setItem("shop_token", data.token);
        localStorage.setItem("shop_user", JSON.stringify(data.user));
        setToken(data.token); setUser(data.user); setShowAuth(false);
      }
    } catch (err) { setError(err.message); }
  };

  const handleLogout = () => {
    localStorage.removeItem("shop_token"); localStorage.removeItem("shop_user");
    setToken(""); setUser(null); setOrders([]); setActiveTab("store");
  };

  const addToCart = (p) => {
    const existing = cart.find((c) => c.product_id === p.id);
    if (existing) {
      if (existing.quantity >= p.stock) return alert("Max available stock reached.");
      setCart(cart.map((c) => c.product_id === p.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { product_id: p.id, name: p.name, price: Number(p.price), quantity: 1 }]);
    }
  };

  const updateCartQty = (id, delta) => {
    setCart(cart.map((c) => c.product_id === id ? { ...c, quantity: c.quantity + delta } : c).filter((c) => c.quantity > 0));
  };

  const handleCheckout = async (e) => {
    e.preventDefault(); setError("");
    if (!token) { setShowAuth(true); return; }
    try {
      const res = await fetch(API_URL + "/orders", {
        method: "POST", headers, body: JSON.stringify({ shipping_address: address, items: cart }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCart([]); setAddress(""); fetchProducts(); fetchOrders(); setActiveTab("orders");
      alert("Order placed successfully!");
    } catch (err) { setError(err.message); }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault(); setError("");
    try {
      const res = await fetch(API_URL + "/products", { method: "POST", headers, body: JSON.stringify(prodForm) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProdForm({ name: "", category: "Apparel", price: "", stock: 10, image_url: "", description: "" });
      fetchProducts();
    } catch (err) { setError(err.message); }
  };

  const handleDeleteProduct = async (id) => {
    await fetch(API_URL + "/products/" + id, { method: "DELETE", headers });
    fetchProducts();
  };

  const handleOrderStatus = async (id, status) => {
    await fetch(API_URL + "/orders/" + id + "/status", { method: "PATCH", headers, body: JSON.stringify({ status }) });
    fetchOrders();
  };
  const categories = ["All", ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) =>
    (category === "All" || p.category === category) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return el("div", { style: styles.page },
    el("header", { style: styles.navbar },
      el("h2", { style: { margin: 0, cursor: "pointer", color: "#ffffff" }, onClick: () => setActiveTab("store") }, "ShopSwift"),
      el("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } },
        el("button", { style: activeTab === "store" ? styles.navActive : styles.navBtn, onClick: () => setActiveTab("store") }, "Storefront"),
        el("button", { style: activeTab === "cart" ? styles.navActive : styles.navBtn, onClick: () => setActiveTab("cart") }, "Cart (" + cartCount + ")"),
        token && el("button", { style: activeTab === "orders" ? styles.navActive : styles.navBtn, onClick: () => setActiveTab("orders") }, user?.role === "admin" ? "All Orders" : "My Orders"),
        user?.role === "admin" && el("button", { style: activeTab === "admin" ? styles.navActive : styles.navBtn, onClick: () => setActiveTab("admin") }, "Admin Panel"),
        token
          ? el("button", { style: styles.secBtn, onClick: handleLogout }, "Logout (" + user?.name + ")")
          : el("button", { style: styles.primaryBtn, onClick: () => setShowAuth(true) }, "Login / Register")
      )
    ),
    el("main", { style: styles.container },
      error && el("div", { style: styles.errBox }, error),

      activeTab === "store" && el(React.Fragment, null,
        el("div", { style: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", justifyContent: "space-between" } },
          el("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
            categories.map((cat) => el("button", { key: cat, style: category === cat ? styles.activePill : styles.pill, onClick: () => setCategory(cat) }, cat))
          ),
          el("input", { style: { ...styles.input, width: 240 }, placeholder: "Search products...", value: search, onChange: (e) => setSearch(e.target.value) })
        ),
        el("div", { style: styles.prodGrid },
          filteredProducts.map((p) => el("div", { key: p.id, style: styles.prodCard },
            renderBanner(p),
            el("div", { style: { padding: 16, display: "flex", flexDirection: "column", flex: 1 } },
              el("span", { style: styles.catBadge }, p.category),
              el("h3", { style: { margin: "8px 0 4px", fontSize: 17 } }, p.name),
              el("p", { style: { color: "#64748b", fontSize: 13, margin: "0 0 12px", flex: 1 } }, p.description),
              el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" } },
                el("strong", { style: { fontSize: 18 } }, "₹" + Number(p.price).toLocaleString()),
                el("span", { style: { fontSize: 12, color: p.stock > 0 ? "#16a34a" : "#ef4444" } }, p.stock > 0 ? p.stock + " in stock" : "Out of stock")
              ),
              el("button", {
                style: p.stock > 0 ? { ...styles.primaryBtn, marginTop: 12, width: "100%" } : { ...styles.secBtn, marginTop: 12, width: "100%", opacity: 0.5 },
                disabled: p.stock === 0,
                onClick: () => addToCart(p)
              }, p.stock > 0 ? "+ Add to Cart" : "Sold Out")
            )
          ))
        )
      ),

      activeTab === "cart" && el("div", { style: styles.card },
        el("h2", { style: { marginTop: 0 } }, "Shopping Cart"),
        cart.length === 0
          ? el("p", { style: { color: "#64748b" } }, "Your cart is empty. Browse the Storefront to add items!")
          : el(React.Fragment, null,
              cart.map((item) => el("div", { key: item.product_id, style: styles.cartRow },
                el("div", null, el("strong", null, item.name), el("div", { style: { fontSize: 13, color: "#64748b" } }, "₹" + item.price.toLocaleString() + " each")),
                el("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                  el("button", { style: styles.qtyBtn, onClick: () => updateCartQty(item.product_id, -1) }, "-"),
                  el("strong", null, item.quantity),
                  el("button", { style: styles.qtyBtn, onClick: () => updateCartQty(item.product_id, 1) }, "+"),
                  el("strong", { style: { minWidth: 80, textAlign: "right" } }, "₹" + (item.price * item.quantity).toLocaleString())
                )
              )),
              el("h3", { style: { textAlign: "right", marginTop: 16 } }, "Grand Total: ₹" + cartTotal.toLocaleString()),
              el("form", { onSubmit: handleCheckout, style: { ...styles.stack, marginTop: 16 } },
                el("input", { style: styles.input, placeholder: "Enter Full Shipping Address", required: true, value: address, onChange: (e) => setAddress(e.target.value) }),
                el("button", { style: styles.primaryBtn, type: "submit" }, token ? "Place Order (₹" + cartTotal.toLocaleString() + ")" : "Login to Place Order")
              )
            )
      ),
      activeTab === "orders" && el("div", null,
        el("h2", { style: { marginTop: 0 } }, user?.role === "admin" ? "Customer Orders Management" : "My Order History"),
        orders.length === 0 ? el("p", { style: { color: "#64748b" } }, "No orders placed yet.") :
        orders.map((ord) => el("div", { key: ord.id, style: styles.card },
          el("div", { style: { display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 } },
            el("div", null, el("strong", null, "Order #" + ord.id), " • ", new Date(ord.created_at).toLocaleDateString(), user?.role === "admin" && " • Customer: " + ord.customer_name),
            el("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
              el("strong", null, "₹" + Number(ord.total_amount).toLocaleString()),
              user?.role === "admin"
                ? el("select", { style: styles.input, value: ord.status, onChange: (e) => handleOrderStatus(ord.id, e.target.value) },
                    el("option", null, "Processing"), el("option", null, "Shipped"), el("option", null, "Delivered"), el("option", null, "Cancelled"))
                : el("span", { style: ord.status === "Delivered" ? styles.badgeOk : styles.badgeWarn }, ord.status)
            )
          ),
          el("p", { style: { fontSize: 13, color: "#64748b", margin: "8px 0" } }, "Ship To: " + ord.shipping_address),
          (ord.items || []).map((it) => el("div", { key: it.id, style: { fontSize: 14, padding: "4px 0" } }, "• " + it.product_name + " × " + it.quantity + " — ₹" + Number(it.unit_price).toLocaleString()))
        ))
      ),

      activeTab === "admin" && user?.role === "admin" && el(React.Fragment, null,
        el("form", { onSubmit: handleAddProduct, style: styles.card },
          el("h3", { style: { marginTop: 0 } }, "+ Add New Product to Catalogue"),
          el("div", { style: styles.rowGrid },
            el("input", { style: styles.input, placeholder: "Product Name", required: true, value: prodForm.name, onChange: (e) => setProdForm({ ...prodForm, name: e.target.value }) }),
            el("input", { style: styles.input, placeholder: "Category (e.g. Electronics)", required: true, value: prodForm.category, onChange: (e) => setProdForm({ ...prodForm, category: e.target.value }) }),
            el("input", { style: styles.input, type: "number", placeholder: "Price (INR)", required: true, value: prodForm.price, onChange: (e) => setProdForm({ ...prodForm, price: e.target.value }) }),
            el("input", { style: styles.input, type: "number", placeholder: "Stock Qty", required: true, value: prodForm.stock, onChange: (e) => setProdForm({ ...prodForm, stock: e.target.value }) }),
            el("input", { style: styles.input, placeholder: "Image URL (Optional)", value: prodForm.image_url, onChange: (e) => setProdForm({ ...prodForm, image_url: e.target.value }) }),
            el("input", { style: styles.input, placeholder: "Short Description", value: prodForm.description, onChange: (e) => setProdForm({ ...prodForm, description: e.target.value }) }),
            el("button", { style: styles.primaryBtn, type: "submit" }, "Publish Product")
          )
        ),
        el("div", { style: styles.tableWrap },
          el("table", { style: styles.table },
            el("thead", null, el("tr", { style: styles.thRow }, ["ID", "Product", "Category", "Price", "Stock", "Action"].map((h) => el("th", { key: h, style: styles.th }, h)))),
            el("tbody", null, products.map((p) => el("tr", { key: p.id, style: styles.tr },
              el("td", { style: styles.td }, p.id),
              el("td", { style: styles.td }, el("strong", null, p.name)),
              el("td", { style: styles.td }, p.category),
              el("td", { style: styles.td }, "₹" + Number(p.price).toLocaleString()),
              el("td", { style: styles.td }, p.stock),
              el("td", { style: styles.td }, el("button", { style: styles.delBtn, onClick: () => handleDeleteProduct(p.id) }, "Delete"))
            )))
          )
        )
      )
    ),

    showAuth && el("div", { style: styles.overlay },
      el("div", { style: styles.modal },
        el("h3", { style: { marginTop: 0 } }, isRegister ? "Create ShopSwift Account" : "Sign In to ShopSwift"),
        el("form", { onSubmit: handleAuth, style: styles.stack },
          isRegister && el("input", { style: styles.input, placeholder: "Full Name", required: true, value: authForm.name, onChange: (e) => setAuthForm({ ...authForm, name: e.target.value }) }),
          el("input", { style: styles.input, type: "email", placeholder: "Email", required: true, value: authForm.email, onChange: (e) => setAuthForm({ ...authForm, email: e.target.value }) }),
          el("input", { style: styles.input, type: "password", placeholder: "Password", required: true, value: authForm.password, onChange: (e) => setAuthForm({ ...authForm, password: e.target.value }) }),
          isRegister && el("select", { style: styles.input, value: authForm.role, onChange: (e) => setAuthForm({ ...authForm, role: e.target.value }) },
            el("option", { value: "customer" }, "Customer Account"),
            el("option", { value: "admin" }, "Store Admin Account")
          ),
          el("div", { style: { display: "flex", gap: 10 } },
            el("button", { style: styles.primaryBtn, type: "submit" }, isRegister ? "Register" : "Login"),
            el("button", { style: styles.secBtn, type: "button", onClick: () => setShowAuth(false) }, "Close")
          )
        ),
        el("p", { style: { marginTop: 12, fontSize: 13 } },
          isRegister ? "Already have an account? " : "New to ShopSwift? ",
          el("span", { style: styles.link, onClick: () => setIsRegister(!isRegister) }, isRegister ? "Login" : "Register")
        )
      )
    ),

    el("footer", { style: { textAlign: "center", padding: "24px 16px", marginTop: "40px", borderTop: "1px solid #e2e8f0", color: "#64748b", fontSize: "13px" } },
      "Built by ", el("strong", { style: { color: "#0f172a" } }, "Krishna Kumar Patel"), " • ",
      el("a", { href: "https://github.com", target: "_blank", rel: "noopener noreferrer", style: { color: "#2563eb", textDecoration: "none", fontWeight: 500 } }, "GitHub (@krishnapatelkp)")
    )
  );
}

const styles = {
  page: { fontFamily: "system-ui, sans-serif", background: "#f8fafc", minHeight: "100vh", color: "#0f172a" },
  navbar: { background: "#0f172a", color: "#fff", padding: "16px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 },
  container: { maxWidth: 1140, margin: "0 auto", padding: "24px 16px" },
  stack: { display: "flex", flexDirection: "column", gap: 10 },
  rowGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 },
  prodGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 20 },
  prodCard: { background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,0.07)", display: "flex", flexDirection: "column" },
  prodImg: { width: "100%", height: 180, objectFit: "cover" },
  catBadge: { background: "#e0e7ff", color: "#3730a3", padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600, alignSelf: "flex-start" },
  input: { padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 },
  primaryBtn: { background: "#2563eb", color: "#fff", border: "none", padding: "10px 16px", borderRadius: 6, cursor: "pointer", fontWeight: 600 },
  secBtn: { background: "#475569", color: "#fff", border: "none", padding: "8px 14px", borderRadius: 6, cursor: "pointer", fontSize: 13 },
  navBtn: { background: "transparent", color: "#cbd5e1", border: "1px solid #334155", padding: "8px 14px", borderRadius: 6, cursor: "pointer", fontSize: 13 },
  navActive: { background: "#2563eb", color: "#fff", border: "1px solid #2563eb", padding: "8px 14px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 600 },
  pill: { background: "#fff", border: "1px solid #cbd5e1", padding: "6px 14px", borderRadius: 99, cursor: "pointer", fontSize: 13 },
  activePill: { background: "#0f172a", color: "#fff", border: "1px solid #0f172a", padding: "6px 14px", borderRadius: 99, cursor: "pointer", fontSize: 13, fontWeight: 600 },
  qtyBtn: { background: "#e2e8f0", border: "none", width: 28, height: 28, borderRadius: 6, cursor: "pointer", fontWeight: 700 },
  delBtn: { background: "#ef4444", color: "#fff", border: "none", padding: "6px 10px", borderRadius: 4, cursor: "pointer", fontSize: 12 },
  link: { color: "#2563eb", cursor: "pointer", fontWeight: 600 },
  errBox: { background: "#fee2e2", color: "#b91c1c", padding: 12, borderRadius: 6, marginBottom: 16, fontSize: 14 },
  card: { background: "#fff", padding: 20, borderRadius: 10, marginBottom: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" },
  cartRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #f1f5f9" },
  tableWrap: { background: "#fff", borderRadius: 10, overflowX: "auto", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" },
  table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
  thRow: { background: "#f1f5f9", borderBottom: "1px solid #e2e8f0" },
  th: { padding: "12px 16px", fontSize: 13, color: "#475569" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 16px", fontSize: 14 },
  badgeOk: { background: "#dcfce7", color: "#166534", padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600 },
  badgeWarn: { background: "#fef3c7", color: "#92400e", padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600 },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center" },
  modal: { background: "#fff", padding: 24, borderRadius: 12, width: 380 },
};
