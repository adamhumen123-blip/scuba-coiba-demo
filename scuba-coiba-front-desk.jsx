import { useState, useEffect, useCallback } from "react";

// ── Persistent Storage helpers ──
const STORAGE_KEYS = {
  clients: "scubacoiba:clients",
  products: "scubacoiba:products",
  priceHistory: "scubacoiba:priceHistory",
  bookings: "scubacoiba:bookings",
  payments: "scubacoiba:payments",
  tripInstances: "scubacoiba:tripInstances",
  tripParticipants: "scubacoiba:tripParticipants",
};

const loadData = async (key, fallback) => {
  try {
    const result = await window.storage.get(key);
    return result ? JSON.parse(result.value) : fallback;
  } catch {
    return fallback;
  }
};
const saveData = async (key, data) => {
  try {
    await window.storage.set(key, JSON.stringify(data));
  } catch (e) {
    console.error("Storage save error:", e);
  }
};

// ── Seed Data ──
const SEED_PRODUCTS = [
  { id: "P001", name: "Discover Scuba Diving", category: "Course", maxPax: 4 },
  { id: "P002", name: "Fun Dive (2 tanks)", category: "Dive", maxPax: 8 },
  { id: "P003", name: "Coiba Island Day Trip", category: "Trip", maxPax: 12 },
  { id: "P004", name: "PADI Open Water Course", category: "Course", maxPax: 4 },
  { id: "P005", name: "Night Dive", category: "Dive", maxPax: 6 },
  { id: "P006", name: "Snorkeling Trip", category: "Trip", maxPax: 16 },
];

const SEED_PRICES = [
  { id: "PH001", productId: "P001", price: 150, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: "2024-12-31" },
  { id: "PH002", productId: "P001", price: 165, currency: "USD", effectiveFrom: "2025-01-01", effectiveTo: null },
  { id: "PH003", productId: "P002", price: 120, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: null },
  { id: "PH004", productId: "P003", price: 250, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: "2024-12-31" },
  { id: "PH005", productId: "P003", price: 275, currency: "USD", effectiveFrom: "2025-01-01", effectiveTo: null },
  { id: "PH006", productId: "P004", price: 450, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: null },
  { id: "PH007", productId: "P005", price: 95, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: null },
  { id: "PH008", productId: "P006", price: 75, currency: "USD", effectiveFrom: "2024-01-01", effectiveTo: null },
];

const SEED_CLIENTS = [
  { id: "C001", firstName: "Maria", lastName: "Garcia", email: "maria@email.com", phone: "+507-6123-4567", certLevel: "Open Water", experience: "10 dives", rentalGear: true, createdAt: "2025-01-15" },
  { id: "C002", firstName: "James", lastName: "Wilson", email: "james.w@email.com", phone: "+1-555-0199", certLevel: "Advanced", experience: "50+ dives", rentalGear: false, createdAt: "2025-02-01" },
  { id: "C003", firstName: "Sofia", lastName: "Martinez", email: "sofia.m@email.com", phone: "+507-6234-5678", certLevel: "None", experience: "Beginner", rentalGear: true, createdAt: "2025-03-10" },
];

// ── Utility ──
const genId = (prefix) => `${prefix}${Date.now().toString(36).toUpperCase()}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const fmtCurrency = (n) => `$${Number(n || 0).toFixed(2)}`;

const getPriceForDate = (prices, productId, date) => {
  const d = new Date(date);
  const match = prices
    .filter((p) => p.productId === productId)
    .find((p) => {
      const from = new Date(p.effectiveFrom);
      const to = p.effectiveTo ? new Date(p.effectiveTo) : new Date("2099-12-31");
      return d >= from && d <= to;
    });
  return match ? match.price : null;
};

// ── Styles ──
const COLORS = {
  ocean: "#0B4F6C",
  oceanLight: "#1A7FA8",
  coral: "#E06D44",
  coralLight: "#F2956B",
  sand: "#F5E6CC",
  sandLight: "#FBF3E6",
  foam: "#E8F4F8",
  deep: "#062A3A",
  white: "#FFFFFF",
  gray100: "#F7F8FA",
  gray200: "#E8ECF0",
  gray300: "#CBD2DA",
  gray500: "#6B7A8D",
  gray700: "#374151",
  green: "#0D9468",
  greenBg: "#ECFDF5",
  red: "#DC2626",
  redBg: "#FEF2F2",
  yellow: "#D97706",
  yellowBg: "#FFFBEB",
};

// ── Components ──
const Badge = ({ children, color = "ocean" }) => {
  const colorMap = {
    ocean: { bg: COLORS.foam, text: COLORS.ocean },
    coral: { bg: "#FEF0EB", text: COLORS.coral },
    green: { bg: COLORS.greenBg, text: COLORS.green },
    red: { bg: COLORS.redBg, text: COLORS.red },
    yellow: { bg: COLORS.yellowBg, text: COLORS.yellow },
    gray: { bg: COLORS.gray200, text: COLORS.gray700 },
  };
  const c = colorMap[color] || colorMap.ocean;
  return (
    <span style={{ display: "inline-block", padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: c.bg, color: c.text }}>
      {children}
    </span>
  );
};

const Button = ({ children, onClick, variant = "primary", size = "md", disabled, style: extraStyle }) => {
  const base = { border: "none", borderRadius: 8, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.15s", fontFamily: "inherit", opacity: disabled ? 0.5 : 1 };
  const sizes = { sm: { padding: "6px 14px", fontSize: 13 }, md: { padding: "10px 20px", fontSize: 14 }, lg: { padding: "14px 28px", fontSize: 15 } };
  const variants = {
    primary: { background: COLORS.coral, color: COLORS.white },
    secondary: { background: COLORS.foam, color: COLORS.ocean, border: `1px solid ${COLORS.oceanLight}` },
    ghost: { background: "transparent", color: COLORS.gray500 },
    danger: { background: COLORS.redBg, color: COLORS.red },
  };
  return <button onClick={onClick} disabled={disabled} style={{ ...base, ...sizes[size], ...variants[variant], ...extraStyle }}>{children}</button>;
};

const Input = ({ label, value, onChange, type = "text", placeholder, required, options, disabled, style: extraStyle }) => {
  const baseInput = { width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${COLORS.gray300}`, fontSize: 14, fontFamily: "inherit", background: disabled ? COLORS.gray100 : COLORS.white, boxSizing: "border-box", outline: "none" };
  return (
    <div style={{ marginBottom: 14, ...extraStyle }}>
      {label && <label style={{ display: "block", marginBottom: 5, fontSize: 13, fontWeight: 600, color: COLORS.gray700 }}>{label}{required && <span style={{ color: COLORS.red }}> *</span>}</label>}
      {options ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...baseInput, cursor: "pointer" }} disabled={disabled}>
          <option value="">— Select —</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ ...baseInput, minHeight: 80, resize: "vertical" }} disabled={disabled} />
      ) : (
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={baseInput} disabled={disabled} />
      )}
    </div>
  );
};

const Card = ({ children, style }) => (
  <div style={{ background: COLORS.white, borderRadius: 12, border: `1px solid ${COLORS.gray200}`, padding: 20, ...style }}>{children}</div>
);

const StatCard = ({ label, value, sub, icon, color = COLORS.ocean }) => (
  <Card style={{ textAlign: "center", flex: 1, minWidth: 140 }}>
    <div style={{ fontSize: 28, marginBottom: 4 }}>{icon}</div>
    <div style={{ fontSize: 26, fontWeight: 700, color, fontVariantNumeric: "tabular-nums" }}>{value}</div>
    <div style={{ fontSize: 13, color: COLORS.gray500, fontWeight: 500 }}>{label}</div>
    {sub && <div style={{ fontSize: 12, color: COLORS.gray500, marginTop: 2 }}>{sub}</div>}
  </Card>
);

const Modal = ({ title, onClose, children, wide }) => (
  <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(6,42,58,0.55)", backdropFilter: "blur(4px)" }} onClick={onClose}>
    <div style={{ background: COLORS.white, borderRadius: 16, width: wide ? 720 : 520, maxHeight: "85vh", overflow: "auto", boxShadow: "0 24px 48px rgba(0,0,0,0.18)" }} onClick={(e) => e.stopPropagation()}>
      <div style={{ padding: "18px 24px", borderBottom: `1px solid ${COLORS.gray200}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: COLORS.white, borderRadius: "16px 16px 0 0", zIndex: 1 }}>
        <h3 style={{ margin: 0, fontSize: 17, color: COLORS.deep }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: COLORS.gray500, lineHeight: 1 }}>✕</button>
      </div>
      <div style={{ padding: 24 }}>{children}</div>
    </div>
  </div>
);

const EmptyState = ({ icon, title, sub, action }) => (
  <div style={{ textAlign: "center", padding: "48px 20px", color: COLORS.gray500 }}>
    <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.5 }}>{icon}</div>
    <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4, color: COLORS.gray700 }}>{title}</div>
    <div style={{ fontSize: 14, marginBottom: 16 }}>{sub}</div>
    {action}
  </div>
);

// ── Main Application ──
export default function ScubaCoibaApp() {
  const [tab, setTab] = useState("dashboard");
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Modals
  const [showClientModal, setShowClientModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [editingBooking, setEditingBooking] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Load persisted data
  useEffect(() => {
    (async () => {
      const [c, p, ph, b, pay] = await Promise.all([
        loadData(STORAGE_KEYS.clients, SEED_CLIENTS),
        loadData(STORAGE_KEYS.products, SEED_PRODUCTS),
        loadData(STORAGE_KEYS.priceHistory, SEED_PRICES),
        loadData(STORAGE_KEYS.bookings, []),
        loadData(STORAGE_KEYS.payments, []),
      ]);
      setClients(c);
      setProducts(p);
      setPriceHistory(ph);
      setBookings(b);
      setPayments(pay);
      setLoaded(true);
    })();
  }, []);

  // Persist on change
  useEffect(() => { if (loaded) saveData(STORAGE_KEYS.clients, clients); }, [clients, loaded]);
  useEffect(() => { if (loaded) saveData(STORAGE_KEYS.products, products); }, [products, loaded]);
  useEffect(() => { if (loaded) saveData(STORAGE_KEYS.priceHistory, priceHistory); }, [priceHistory, loaded]);
  useEffect(() => { if (loaded) saveData(STORAGE_KEYS.bookings, bookings); }, [bookings, loaded]);
  useEffect(() => { if (loaded) saveData(STORAGE_KEYS.payments, payments); }, [payments, loaded]);

  // ── Computed ──
  const getBookingBalance = useCallback((bookingId) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return 0;
    const paid = payments.filter((p) => p.bookingId === bookingId).reduce((s, p) => s + Number(p.amount), 0);
    return booking.totalPrice - paid;
  }, [bookings, payments]);

  const getBookingPaid = useCallback((bookingId) => {
    return payments.filter((p) => p.bookingId === bookingId).reduce((s, p) => s + Number(p.amount), 0);
  }, [payments]);

  const getBookingStatus = useCallback((bookingId) => {
    const bal = getBookingBalance(bookingId);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return "Unknown";
    const paid = getBookingPaid(bookingId);
    if (paid === 0) return "Pending";
    if (bal <= 0) return "Paid";
    return "Deposit";
  }, [bookings, getBookingBalance, getBookingPaid]);

  const totalRevenue = payments.reduce((s, p) => s + Number(p.amount), 0);
  const openBalances = bookings.reduce((s, b) => s + Math.max(0, getBookingBalance(b.id)), 0);
  const todayBookings = bookings.filter((b) => b.tripDate === new Date().toISOString().split("T")[0]).length;

  // ── Client Handlers ──
  const handleSaveClient = (data) => {
    if (editingClient) {
      setClients((prev) => prev.map((c) => (c.id === editingClient.id ? { ...c, ...data } : c)));
    } else {
      setClients((prev) => [...prev, { ...data, id: genId("C"), createdAt: new Date().toISOString().split("T")[0] }]);
    }
    setShowClientModal(false);
    setEditingClient(null);
  };

  // ── Booking Handlers ──
  const handleSaveBooking = (data) => {
    const price = getPriceForDate(priceHistory, data.productId, data.tripDate);
    const isCouple = data.bookingType === "Couple";
    const totalPrice = price ? price * (isCouple ? 2 : 1) : 0;
    const product = products.find((p) => p.id === data.productId);
    const newBooking = {
      ...data,
      id: genId("B"),
      unitPrice: price,
      totalPrice,
      productName: product?.name || "",
      createdAt: new Date().toISOString().split("T")[0],
    };
    setBookings((prev) => [...prev, newBooking]);
    setShowBookingModal(false);
  };

  // ── Payment Handlers ──
  const handleSavePayment = (data) => {
    setPayments((prev) => [...prev, { ...data, id: genId("PAY"), createdAt: new Date().toISOString().split("T")[0] }]);
    setShowPaymentModal(false);
  };

  // ── Navigation ──
  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "clients", label: "Clients", icon: "👤" },
    { id: "bookings", label: "Bookings", icon: "📋" },
    { id: "payments", label: "Payments", icon: "💳" },
    { id: "prices", label: "Price List", icon: "🏷️" },
    { id: "manifest", label: "Manifests", icon: "🚤" },
  ];

  if (!loaded) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "'DM Sans', sans-serif", color: COLORS.ocean }}>Loading Scuba Coiba...</div>;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: COLORS.gray100, minHeight: "100vh", color: COLORS.gray700 }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <header style={{ background: `linear-gradient(135deg, ${COLORS.deep} 0%, ${COLORS.ocean} 100%)`, color: COLORS.white, padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 12px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 30 }}>🐠</span>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.5 }}>Scuba Coiba</div>
            <div style={{ fontSize: 12, opacity: 0.7, fontWeight: 500 }}>Front Desk Operations</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" size="sm" onClick={() => { setEditingClient(null); setShowClientModal(true); }} style={{ background: "rgba(255,255,255,0.15)", color: COLORS.white, border: "1px solid rgba(255,255,255,0.25)" }}>+ Client</Button>
          <Button size="sm" onClick={() => setShowBookingModal(true)}>+ Booking</Button>
        </div>
      </header>

      {/* Tab Bar */}
      <nav style={{ background: COLORS.white, borderBottom: `1px solid ${COLORS.gray200}`, display: "flex", gap: 0, overflowX: "auto", padding: "0 20px" }}>
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: "none", border: "none", padding: "14px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", color: tab === t.id ? COLORS.ocean : COLORS.gray500,
            borderBottom: tab === t.id ? `3px solid ${COLORS.coral}` : "3px solid transparent", transition: "all 0.15s", whiteSpace: "nowrap"
          }}>
            <span style={{ marginRight: 6 }}>{t.icon}</span>{t.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div>
            <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
              <StatCard icon="👤" label="Total Clients" value={clients.length} color={COLORS.ocean} />
              <StatCard icon="📋" label="Total Bookings" value={bookings.length} color={COLORS.oceanLight} />
              <StatCard icon="💰" label="Revenue Received" value={fmtCurrency(totalRevenue)} color={COLORS.green} />
              <StatCard icon="⏳" label="Open Balances" value={fmtCurrency(openBalances)} color={openBalances > 0 ? COLORS.yellow : COLORS.green} />
              <StatCard icon="🚤" label="Today's Trips" value={todayBookings} color={COLORS.coral} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <Card>
                <h4 style={{ margin: "0 0 14px", color: COLORS.deep }}>Recent Bookings</h4>
                {bookings.length === 0 ? <div style={{ color: COLORS.gray500, fontSize: 14 }}>No bookings yet</div> : (
                  bookings.slice(-5).reverse().map((b) => {
                    const client = clients.find((c) => c.id === b.clientId);
                    const status = getBookingStatus(b.id);
                    return (
                      <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${COLORS.gray100}` }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{client ? `${client.firstName} ${client.lastName}` : b.clientId}</div>
                          <div style={{ fontSize: 12, color: COLORS.gray500 }}>{b.productName} · {fmtDate(b.tripDate)}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{fmtCurrency(b.totalPrice)}</div>
                          <Badge color={status === "Paid" ? "green" : status === "Deposit" ? "yellow" : "red"}>{status}</Badge>
                        </div>
                      </div>
                    );
                  })
                )}
              </Card>

              <Card>
                <h4 style={{ margin: "0 0 14px", color: COLORS.deep }}>Outstanding Balances</h4>
                {bookings.filter((b) => getBookingBalance(b.id) > 0).length === 0
                  ? <div style={{ color: COLORS.gray500, fontSize: 14 }}>All balances settled! 🎉</div>
                  : bookings.filter((b) => getBookingBalance(b.id) > 0).map((b) => {
                    const client = clients.find((c) => c.id === b.clientId);
                    return (
                      <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${COLORS.gray100}` }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{client ? `${client.firstName} ${client.lastName}` : "—"}</div>
                          <div style={{ fontSize: 12, color: COLORS.gray500 }}>{b.productName}</div>
                        </div>
                        <div style={{ fontWeight: 700, color: COLORS.red }}>{fmtCurrency(getBookingBalance(b.id))}</div>
                      </div>
                    );
                  })}
              </Card>
            </div>
          </div>
        )}

        {/* ── CLIENTS ── */}
        {tab === "clients" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: COLORS.deep }}>Clients</h2>
              <div style={{ display: "flex", gap: 10 }}>
                <input placeholder="Search clients..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${COLORS.gray300}`, fontSize: 14, fontFamily: "inherit", width: 220 }} />
                <Button onClick={() => { setEditingClient(null); setShowClientModal(true); }}>+ New Client</Button>
              </div>
            </div>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ background: COLORS.foam, textAlign: "left" }}>
                    {["Name", "Email", "Phone", "Certification", "Gear Rental", "Actions"].map((h) => (
                      <th key={h} style={{ padding: "12px 16px", fontWeight: 600, color: COLORS.ocean, fontSize: 13, borderBottom: `2px solid ${COLORS.gray200}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clients.filter((c) => `${c.firstName} ${c.lastName} ${c.email}`.toLowerCase().includes(searchTerm.toLowerCase())).map((c) => (
                    <tr key={c.id} style={{ borderBottom: `1px solid ${COLORS.gray100}` }}>
                      <td style={{ padding: "12px 16px", fontWeight: 600 }}>{c.firstName} {c.lastName}</td>
                      <td style={{ padding: "12px 16px", color: COLORS.gray500 }}>{c.email}</td>
                      <td style={{ padding: "12px 16px" }}>{c.phone}</td>
                      <td style={{ padding: "12px 16px" }}><Badge color={c.certLevel === "None" ? "gray" : "ocean"}>{c.certLevel}</Badge></td>
                      <td style={{ padding: "12px 16px" }}>{c.rentalGear ? <Badge color="coral">Yes</Badge> : <Badge color="gray">No</Badge>}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <Button variant="ghost" size="sm" onClick={() => { setEditingClient(c); setShowClientModal(true); }}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {clients.length === 0 && <EmptyState icon="👤" title="No clients yet" sub="Add your first client to get started" action={<Button onClick={() => setShowClientModal(true)}>+ Add Client</Button>} />}
            </Card>
          </div>
        )}

        {/* ── BOOKINGS ── */}
        {tab === "bookings" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: COLORS.deep }}>Bookings</h2>
              <Button onClick={() => setShowBookingModal(true)}>+ New Booking</Button>
            </div>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ background: COLORS.foam, textAlign: "left" }}>
                    {["Booking ID", "Client", "Product", "Type", "Trip Date", "Price", "Paid", "Balance", "Status", "Actions"].map((h) => (
                      <th key={h} style={{ padding: "12px 14px", fontWeight: 600, color: COLORS.ocean, fontSize: 12, borderBottom: `2px solid ${COLORS.gray200}`, whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => {
                    const client = clients.find((c) => c.id === b.clientId);
                    const client2 = b.clientId2 ? clients.find((c) => c.id === b.clientId2) : null;
                    const status = getBookingStatus(b.id);
                    const balance = getBookingBalance(b.id);
                    const paid = getBookingPaid(b.id);
                    return (
                      <tr key={b.id} style={{ borderBottom: `1px solid ${COLORS.gray100}` }}>
                        <td style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: 12, color: COLORS.gray500 }}>{b.id}</td>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ fontWeight: 600 }}>{client ? `${client.firstName} ${client.lastName}` : "—"}</div>
                          {client2 && <div style={{ fontSize: 12, color: COLORS.gray500 }}>+ {client2.firstName} {client2.lastName}</div>}
                        </td>
                        <td style={{ padding: "12px 14px" }}>{b.productName}</td>
                        <td style={{ padding: "12px 14px" }}><Badge color={b.bookingType === "Couple" ? "coral" : "ocean"}>{b.bookingType}</Badge></td>
                        <td style={{ padding: "12px 14px" }}>{fmtDate(b.tripDate)}</td>
                        <td style={{ padding: "12px 14px", fontWeight: 600 }}>{fmtCurrency(b.totalPrice)}</td>
                        <td style={{ padding: "12px 14px", color: COLORS.green }}>{fmtCurrency(paid)}</td>
                        <td style={{ padding: "12px 14px", fontWeight: 600, color: balance > 0 ? COLORS.red : COLORS.green }}>{fmtCurrency(balance)}</td>
                        <td style={{ padding: "12px 14px" }}><Badge color={status === "Paid" ? "green" : status === "Deposit" ? "yellow" : "red"}>{status}</Badge></td>
                        <td style={{ padding: "12px 14px" }}>
                          <Button variant="secondary" size="sm" onClick={() => { setEditingBooking(b); setShowPaymentModal(true); }}>Pay</Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {bookings.length === 0 && <EmptyState icon="📋" title="No bookings yet" sub="Create your first booking" action={<Button onClick={() => setShowBookingModal(true)}>+ New Booking</Button>} />}
            </Card>
          </div>
        )}

        {/* ── PAYMENTS ── */}
        {tab === "payments" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: COLORS.deep }}>Payment History</h2>
              <Button onClick={() => { setEditingBooking(null); setShowPaymentModal(true); }}>+ Record Payment</Button>
            </div>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ background: COLORS.foam, textAlign: "left" }}>
                    {["Payment ID", "Booking", "Client", "Amount", "Type", "Method", "Date", "Notes"].map((h) => (
                      <th key={h} style={{ padding: "12px 14px", fontWeight: 600, color: COLORS.ocean, fontSize: 12, borderBottom: `2px solid ${COLORS.gray200}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => {
                    const booking = bookings.find((b) => b.id === p.bookingId);
                    const client = booking ? clients.find((c) => c.id === booking.clientId) : null;
                    return (
                      <tr key={p.id} style={{ borderBottom: `1px solid ${COLORS.gray100}` }}>
                        <td style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: 12, color: COLORS.gray500 }}>{p.id}</td>
                        <td style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: 12 }}>{p.bookingId}</td>
                        <td style={{ padding: "12px 14px", fontWeight: 600 }}>{client ? `${client.firstName} ${client.lastName}` : "—"}</td>
                        <td style={{ padding: "12px 14px", fontWeight: 700, color: COLORS.green }}>{fmtCurrency(p.amount)}</td>
                        <td style={{ padding: "12px 14px" }}><Badge color={p.paymentType === "Full" ? "green" : "yellow"}>{p.paymentType}</Badge></td>
                        <td style={{ padding: "12px 14px" }}>{p.method}</td>
                        <td style={{ padding: "12px 14px" }}>{fmtDate(p.createdAt)}</td>
                        <td style={{ padding: "12px 14px", color: COLORS.gray500, fontSize: 13 }}>{p.notes || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {payments.length === 0 && <EmptyState icon="💳" title="No payments recorded" sub="Record a payment against a booking" />}
            </Card>
          </div>
        )}

        {/* ── PRICES ── */}
        {tab === "prices" && (
          <div>
            <h2 style={{ margin: "0 0 18px", fontSize: 20, color: COLORS.deep }}>Product Price List</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
              {products.map((p) => {
                const prices = priceHistory.filter((ph) => ph.productId === p.id).sort((a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom));
                const currentPrice = prices.find((pr) => !pr.effectiveTo || new Date(pr.effectiveTo) >= new Date());
                return (
                  <Card key={p.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: COLORS.deep }}>{p.name}</div>
                        <Badge color="gray">{p.category}</Badge>
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.coral }}>{currentPrice ? fmtCurrency(currentPrice.price) : "—"}</div>
                    </div>
                    <div style={{ fontSize: 12, color: COLORS.gray500, marginBottom: 8 }}>Max capacity: {p.maxPax} pax</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.gray500, marginBottom: 6 }}>Price History:</div>
                    {prices.map((ph) => (
                      <div key={ph.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", color: COLORS.gray500, borderTop: `1px solid ${COLORS.gray100}` }}>
                        <span>{fmtDate(ph.effectiveFrom)} → {ph.effectiveTo ? fmtDate(ph.effectiveTo) : "Current"}</span>
                        <span style={{ fontWeight: 600 }}>{fmtCurrency(ph.price)}</span>
                      </div>
                    ))}
                  </Card>
                );
              })}
            </div>
            <Card style={{ marginTop: 20, background: COLORS.foam, border: `1px solid ${COLORS.oceanLight}22` }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span style={{ fontSize: 20 }}>ℹ️</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: COLORS.ocean, marginBottom: 4 }}>Price Snapshot Protection</div>
                  <div style={{ fontSize: 13, color: COLORS.gray700, lineHeight: 1.5 }}>
                    When a booking is created, the current price is <strong>locked as a snapshot</strong> on the booking record. Changing prices in this list will only affect <strong>future bookings</strong> — past bookings retain the price that was active at the time they were created. This ensures accurate historical reporting.
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ── MANIFEST ── */}
        {tab === "manifest" && (
          <div>
            <h2 style={{ margin: "0 0 18px", fontSize: 20, color: COLORS.deep }}>Trip Manifests</h2>
            {(() => {
              const byDate = {};
              bookings.forEach((b) => {
                if (!byDate[b.tripDate]) byDate[b.tripDate] = [];
                byDate[b.tripDate].push(b);
              });
              const dates = Object.keys(byDate).sort((a, b) => new Date(b) - new Date(a));
              if (dates.length === 0) return <EmptyState icon="🚤" title="No trips scheduled" sub="Bookings will appear here grouped by trip date" />;
              return dates.map((date) => (
                <Card key={date} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 22 }}>📅</span>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: COLORS.deep }}>{new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
                        <div style={{ fontSize: 13, color: COLORS.gray500 }}>{byDate[date].length} booking(s) · {byDate[date].reduce((s, b) => s + (b.bookingType === "Couple" ? 2 : 1), 0)} participant(s)</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.ocean }}>{fmtCurrency(byDate[date].reduce((s, b) => s + b.totalPrice, 0))}</div>
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: COLORS.gray100 }}>
                        {["Client(s)", "Product", "Type", "Price", "Status"].map((h) => (
                          <th key={h} style={{ padding: "8px 12px", fontWeight: 600, color: COLORS.gray500, textAlign: "left", fontSize: 12 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {byDate[date].map((b) => {
                        const client = clients.find((c) => c.id === b.clientId);
                        const client2 = b.clientId2 ? clients.find((c) => c.id === b.clientId2) : null;
                        const status = getBookingStatus(b.id);
                        return (
                          <tr key={b.id} style={{ borderBottom: `1px solid ${COLORS.gray100}` }}>
                            <td style={{ padding: "10px 12px" }}>
                              <div style={{ fontWeight: 600 }}>{client ? `${client.firstName} ${client.lastName}` : "—"}</div>
                              {client2 && <div style={{ fontSize: 12, color: COLORS.gray500 }}>+ {client2.firstName} {client2.lastName}</div>}
                              {client?.certLevel && <span style={{ fontSize: 11, color: COLORS.gray500 }}>{client.certLevel}</span>}
                            </td>
                            <td style={{ padding: "10px 12px" }}>{b.productName}</td>
                            <td style={{ padding: "10px 12px" }}><Badge color={b.bookingType === "Couple" ? "coral" : "ocean"}>{b.bookingType}</Badge></td>
                            <td style={{ padding: "10px 12px", fontWeight: 600 }}>{fmtCurrency(b.totalPrice)}</td>
                            <td style={{ padding: "10px 12px" }}><Badge color={status === "Paid" ? "green" : status === "Deposit" ? "yellow" : "red"}>{status}</Badge></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </Card>
              ));
            })()}
          </div>
        )}
      </main>

      {/* ── CLIENT MODAL ── */}
      {showClientModal && (
        <ClientModal client={editingClient} onSave={handleSaveClient} onClose={() => { setShowClientModal(false); setEditingClient(null); }} />
      )}

      {/* ── BOOKING MODAL ── */}
      {showBookingModal && (
        <BookingModal clients={clients} products={products} priceHistory={priceHistory} onSave={handleSaveBooking} onClose={() => setShowBookingModal(false)} />
      )}

      {/* ── PAYMENT MODAL ── */}
      {showPaymentModal && (
        <PaymentModal bookings={bookings} clients={clients} preselectedBooking={editingBooking} getBalance={getBookingBalance} onSave={handleSavePayment} onClose={() => { setShowPaymentModal(false); setEditingBooking(null); }} />
      )}
    </div>
  );
}

// ── CLIENT FORM MODAL ──
function ClientModal({ client, onSave, onClose }) {
  const [form, setForm] = useState(client || { firstName: "", lastName: "", email: "", phone: "", certLevel: "None", experience: "", rentalGear: false });
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  return (
    <Modal title={client ? "Edit Client" : "New Client"} onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
        <Input label="First Name" required value={form.firstName} onChange={(v) => set("firstName", v)} />
        <Input label="Last Name" required value={form.lastName} onChange={(v) => set("lastName", v)} />
      </div>
      <Input label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} />
      <Input label="Phone" value={form.phone} onChange={(v) => set("phone", v)} placeholder="+507-6123-4567" />
      <Input label="Certification Level" value={form.certLevel} onChange={(v) => set("certLevel", v)} options={[
        { value: "None", label: "None / Beginner" }, { value: "Open Water", label: "PADI Open Water" }, { value: "Advanced", label: "PADI Advanced" },
        { value: "Rescue", label: "Rescue Diver" }, { value: "Divemaster", label: "Divemaster" }, { value: "Instructor", label: "Instructor" },
      ]} />
      <Input label="Experience" value={form.experience} onChange={(v) => set("experience", v)} placeholder="e.g., 10 dives, beginner, 100+ dives" />
      <div style={{ marginBottom: 14 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
          <input type="checkbox" checked={form.rentalGear} onChange={(e) => set("rentalGear", e.target.checked)} />
          <span style={{ fontWeight: 600, color: COLORS.gray700 }}>Needs rental gear</span>
        </label>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={!form.firstName || !form.lastName}>{client ? "Save Changes" : "Add Client"}</Button>
      </div>
    </Modal>
  );
}

// ── BOOKING FORM MODAL ──
function BookingModal({ clients, products, priceHistory, onSave, onClose }) {
  const [form, setForm] = useState({ clientId: "", clientId2: "", productId: "", tripDate: "", bookingType: "Single", notes: "" });
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const price = form.productId && form.tripDate ? getPriceForDate(priceHistory, form.productId, form.tripDate) : null;
  const isCouple = form.bookingType === "Couple";
  const total = price ? price * (isCouple ? 2 : 1) : null;

  return (
    <Modal title="New Booking" onClose={onClose} wide>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
        <Input label="Booking Type" required value={form.bookingType} onChange={(v) => set("bookingType", v)} options={[
          { value: "Single", label: "Single (1 person)" }, { value: "Couple", label: "Couple (2 people)" },
        ]} />
        <Input label="Trip Date" required type="date" value={form.tripDate} onChange={(v) => set("tripDate", v)} />
      </div>
      <Input label="Primary Client" required value={form.clientId} onChange={(v) => set("clientId", v)} options={clients.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
      {isCouple && (
        <Input label="Second Client (Couple)" required value={form.clientId2} onChange={(v) => set("clientId2", v)} options={clients.filter((c) => c.id !== form.clientId).map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
      )}
      <Input label="Product" required value={form.productId} onChange={(v) => set("productId", v)} options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.category})` }))} />

      {price !== null && (
        <Card style={{ background: COLORS.foam, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, color: COLORS.gray500, fontWeight: 500 }}>Price per person</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.ocean }}>{fmtCurrency(price)}</div>
            </div>
            {isCouple && (
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 13, color: COLORS.gray500, fontWeight: 500 }}>Total (×2)</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.coral }}>{fmtCurrency(total)}</div>
              </div>
            )}
          </div>
          <div style={{ fontSize: 12, color: COLORS.gray500, marginTop: 8, fontStyle: "italic" }}>
            ⚡ Price snapshot: This price will be locked to this booking and won't change even if prices are updated later.
          </div>
        </Card>
      )}
      {form.productId && form.tripDate && price === null && (
        <Card style={{ background: COLORS.redBg, marginBottom: 14 }}>
          <div style={{ color: COLORS.red, fontSize: 14, fontWeight: 600 }}>⚠️ No price found for this product on the selected date. Please check the Price List.</div>
        </Card>
      )}

      <Input label="Notes" type="textarea" value={form.notes} onChange={(v) => set("notes", v)} placeholder="Special requests, gear notes..." />

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={!form.clientId || !form.productId || !form.tripDate || price === null || (isCouple && !form.clientId2)}>Create Booking</Button>
      </div>
    </Modal>
  );
}

// ── PAYMENT FORM MODAL ──
function PaymentModal({ bookings, clients, preselectedBooking, getBalance, onSave, onClose }) {
  const [form, setForm] = useState({
    bookingId: preselectedBooking?.id || "",
    amount: "",
    paymentType: "Deposit",
    method: "Cash",
    notes: "",
  });
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const balance = form.bookingId ? getBalance(form.bookingId) : 0;
  const booking = bookings.find((b) => b.id === form.bookingId);

  return (
    <Modal title="Record Payment" onClose={onClose}>
      <Input label="Booking" required value={form.bookingId} onChange={(v) => set("bookingId", v)} options={bookings.map((b) => {
        const client = clients.find((c) => c.id === b.clientId);
        return { value: b.id, label: `${b.id} — ${client ? `${client.firstName} ${client.lastName}` : "?"} — ${b.productName}` };
      })} />
      {booking && (
        <Card style={{ background: COLORS.foam, marginBottom: 14, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
            <span style={{ color: COLORS.gray500 }}>Total Price:</span>
            <span style={{ fontWeight: 700 }}>{fmtCurrency(booking.totalPrice)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginTop: 4 }}>
            <span style={{ color: COLORS.gray500 }}>Remaining Balance:</span>
            <span style={{ fontWeight: 700, color: balance > 0 ? COLORS.red : COLORS.green }}>{fmtCurrency(balance)}</span>
          </div>
        </Card>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
        <Input label="Amount (USD)" required type="number" value={form.amount} onChange={(v) => set("amount", v)} placeholder="0.00" />
        <Input label="Payment Type" value={form.paymentType} onChange={(v) => set("paymentType", v)} options={[
          { value: "Deposit", label: "Deposit" }, { value: "Balance", label: "Balance Payment" }, { value: "Full", label: "Full Payment" },
        ]} />
      </div>
      <Input label="Payment Method" value={form.method} onChange={(v) => set("method", v)} options={[
        { value: "Cash", label: "Cash" }, { value: "Credit Card", label: "Credit Card" }, { value: "Bank Transfer", label: "Bank Transfer" }, { value: "Zelle", label: "Zelle" }, { value: "PayPal", label: "PayPal" },
      ]} />
      <Input label="Notes" type="textarea" value={form.notes} onChange={(v) => set("notes", v)} placeholder="Receipt number, reference..." />
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={!form.bookingId || !form.amount || Number(form.amount) <= 0}>Record Payment</Button>
      </div>
    </Modal>
  );
}
