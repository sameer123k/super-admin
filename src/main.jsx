import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, AlertTriangle, ArrowRight, Ban, Bell,
  Building2, LayoutDashboard, LogOut, Megaphone, Menu, Search, Settings,
  ShieldCheck, SlidersHorizontal, Truck, Users, Wrench, CreditCard, Receipt, Check
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import "./style.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? "" : "http://localhost:5000");
const API = `${API_BASE_URL}/api/super-admin`;

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message || "Request failed");
  return body.data;
}

function App() {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState("dashboard");
  const [pageLoading, setPageLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api("/auth/me").then(setAdmin).catch(() => setAdmin(null)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!admin) return undefined;
    setPageLoading(true);
    const timer = window.setTimeout(() => setPageLoading(false), 300);
    return () => window.clearTimeout(timer);
  }, [page, admin]);

  if (loading) return <div className="loading">Loading secure workspace…</div>;
  if (!admin) return <Login onLogin={(data) => setAdmin(data.admin)} />;

  return (
    <div className="admin-shell">
      {pageLoading && (
        <div className="global-route-loader" role="status" aria-live="polite" aria-label="Loading page">
          <span className="global-loader-spinner" />
          <strong>Loading…</strong>
        </div>
      )}
      {sidebarOpen && <button className="mobile-sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={sidebarOpen ? "open" : ""}>
        <div className="brand"><ShieldCheck /><div><strong>Transport Hisab</strong><span>Super Admin</span></div></div>
        <nav>
          {[
            ["dashboard", LayoutDashboard, "Dashboard"],
            ["businesses", Building2, "Businesses"],
            ["users", Users, "Users"],
            ["subscriptions", CreditCard, "Subscriptions"],
            ["subscription-plans", CreditCard, "Subscription plans"],
            ["payment-requests", Receipt, "Payment requests"],
            ["payment-settings", Settings, "Payment settings"],
            ["notifications", Bell, "Security alerts"],
            ["maintenance", Wrench, "Maintenance"],
            ["announcements", Megaphone, "Announcements"],
            ["settings", SlidersHorizontal, "Global settings"]
          ].map(([key, Icon, label]) => (
            <button key={key} className={page === key ? "active" : ""} onClick={() => { setPage(key); setSidebarOpen(false); }}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
      </aside>
      <main>
        <header>
          <div className="header-title-row">
            <button className="mobile-menu-button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={20}/></button>
            <div><span className="eyebrow">Owner workspace</span><h1>{page.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}</h1></div>
          </div>
          <div className="header-admin-actions">
            <div className="owner">
              <span className="owner-avatar">{(admin.admin?.name || admin.name || "Super Admin").charAt(0).toUpperCase()}</span>
              <div className="owner-copy">
                <strong>{admin.admin?.name || admin.name || "Super Admin"}</strong>
                <span>{admin.admin?.email || admin.email}</span>
              </div>
            </div>
            <button
              className="header-logout"
              onClick={async () => { await api("/auth/logout", { method: "POST" }); setAdmin(null); }}
            >
              <LogOut size={17} />Logout
            </button>
          </div>
        </header>
        {page === "dashboard" && <Dashboard />}
        {page === "businesses" && <BusinessesPage />}
        {page === "users" && <UsersPage />}
        {page === "subscriptions" && <SubscriptionsPage />}
        {page === "subscription-plans" && <SubscriptionPlansPage />}
        {page === "payment-requests" && <PaymentRequestsPage />}
        {page === "payment-settings" && <PaymentSettingsPage />}
        {page === "notifications" && <NotificationsPage />}
        {page === "maintenance" && <MaintenancePage />}
        {page === "announcements" && <AnnouncementsPage />}
        {page === "settings" && <SettingsPage />}
      </main>
    </div>
  );
}

function Login({ onLogin }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false);
  return (
    <div className="login-page">
      <form className="login-card" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true); setError("");
        try {
          const values = Object.fromEntries(new FormData(event.currentTarget));
          if (recovering) {
            await api("/auth/recover", {
              method: "POST",
              body: JSON.stringify({
                email: values.email,
                recoveryCode: values.recoveryCode,
                newPassword: values.newPassword
              })
            });
            setRecovering(false);
            setError("Password reset. Sign in with the new password.");
          } else {
            const data = await api("/auth/login", { method: "POST", body: JSON.stringify(values) });
            onLogin(data);
          }
        } catch (e) { setError(e.message); } finally { setBusy(false); }
      }}>
        <div className="login-icon"><ShieldCheck /></div>
        <span className="eyebrow">Private access</span>
        <h1>Super Admin</h1>
        <p>Owner-only control center for Transport Hisab.</p>
        {error && <div className="alert">{error}</div>}
        <label>Email address<input name="email" type="email" required autoComplete="username" /></label>
        {recovering ? (
          <>
            <label>Owner recovery code<input name="recoveryCode" type="password" required minLength={32} autoComplete="off" /></label>
            <label>New password<input name="newPassword" type="password" required minLength={8} autoComplete="new-password" /></label>
            <button disabled={busy}>{busy ? "Resetting…" : "Reset password"}<ArrowRight size={18} /></button>
            <button type="button" className="text-link" onClick={() => { setRecovering(false); setError(""); }}>Back to sign in</button>
          </>
        ) : (
          <>
            <label>Password<input name="password" type="password" required minLength={8} autoComplete="current-password" /></label>
            <button disabled={busy}>{busy ? "Verifying…" : "Secure sign in"}<ArrowRight size={18} /></button>
            <button type="button" className="text-link" onClick={() => { setRecovering(true); setError(""); }}>Forgot password?</button>
          </>
        )}
      </form>
    </div>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api("/dashboard").then(setData).catch(console.error); }, []);
  if (!data) return <div className="empty">Loading dashboard…</div>;
  const cards = [
    ["Total received", `₹${Number(data.cards.totalReceivedAmount || 0).toLocaleString("en-IN")}`, CreditCard, "blue"],
    ["Total users", data.cards.totalUsers, Users, "violet"],
    ["Active users", data.cards.activeUsers, ShieldCheck, "green"],
    ["Businesses", data.cards.totalBusinesses, Building2, "cyan"],
    ["Suspended", data.cards.suspendedBusinesses, Ban, "orange"],
    ["Security alerts", data.cards.unreadNotifications, Bell, "red"]
  ];
  return (
    <>
      <div className="metric-grid">{cards.map(([label, value, Icon, tone]) => (
        <article className={`metric metric-${tone}`} key={label}>
          <div className="metric-copy"><span>{label}</span><strong>{value}</strong></div>
          <span className="metric-icon"><Icon /></span>
        </article>
      ))}</div>
      <section className="panel">
        <div className="panel-head"><div><span className="eyebrow">30-day trend</span><h2>User growth</h2></div></div>
        <div className="chart"><ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.growth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="_id" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="users" fill="#2563eb" radius={[6, 6, 0, 0]} /></BarChart>
        </ResponsiveContainer></div>
      </section>
    </>
  );
}

function BusinessesPage() {
  const [data, setData] = useState({ businesses: [], pagination: {} });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  async function load() {
    setData(await api(`/businesses?page=${page}&limit=20&search=${encodeURIComponent(search)}&status=${status}`));
  }
  useEffect(() => { load(); }, [page, status]);
  async function changeStatus(id, nextStatus) {
    await api(`/businesses/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
    await load();
  }
  return (
    <section className="panel">
      <div className="panel-head">
        <div><span className="eyebrow">Tenant control</span><h2>Business accounts</h2></div>
        <div className="toolbar">
          <label className="search"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search business or owner" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
          <button onClick={load}>Search</button>
        </div>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Business</th><th>Owner</th><th>Status</th><th>Usage</th><th>Actions</th></tr></thead><tbody>
        {data.businesses.map((business) => <tr key={business._id}>
          <td><strong>{business.name}</strong><span>{business.email}</span></td>
          <td><strong>{business.ownerName}</strong><span>{business.mobile}</span></td>
          <td><span className={`badge ${business.status === "active" ? "active" : "blocked"}`}>{business.status}</span></td>
          <td>
            <span>{business.usage.users} users · {business.usage.activeUsers} active memberships</span>
            <span>{business.usage.vehicles} vehicles · {business.usage.trips} trips · {business.usage.drivers} drivers · {business.usage.transporters} parties</span>
          </td>
          <td><button className="table-action" onClick={() => changeStatus(business._id, business.status === "active" ? "suspended" : "active")}>
            {business.status === "active" ? "Suspend" : "Activate"}
          </button></td>
        </tr>)}
      </tbody></table></div>
      <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pagination.pages || 1}</span><button disabled={page >= (data.pagination.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
    </section>
  );
}

function OperationsPage() {
  const [moduleName, setModuleName] = useState("trips");
  const [data, setData] = useState({ items: [], pagination: {} });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  async function load() {
    setData(await api(`/operations?module=${moduleName}&page=${page}&limit=20&search=${encodeURIComponent(search)}`));
  }
  useEffect(() => { setPage(1); load(); }, [moduleName]);
  useEffect(() => { load(); }, [page]);
  return (
    <section className="panel">
      <div className="panel-head">
        <div><span className="eyebrow">Cross-tenant operations</span><h2>Software modules</h2></div>
        <div className="toolbar">
          <select value={moduleName} onChange={(e) => setModuleName(e.target.value)}><option value="trips">Trips</option><option value="vehicles">Vehicles</option><option value="drivers">Drivers</option><option value="transporters">Transporters</option></select>
          <label className="search"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records" /></label>
          <button onClick={load}>Search</button>
        </div>
      </div>
      <div className="table-wrap"><table><thead><tr>
        <th>{moduleName === "trips" ? "Trip" : "Record"}</th><th>Business</th><th>Details</th><th>Status / date</th>
      </tr></thead><tbody>
        {data.items.map((item) => (
          <tr key={item._id}>
            <td><strong>{item.tripNumber || item.registrationNumber || item.fullName || item.transportName || item._id}</strong></td>
            <td>{item.tenantId?.name || item.tenantId || "—"}</td>
            <td>
              {moduleName === "trips" ? `${item.sourceLocation || ""} → ${item.destinationLocation || ""}` :
                moduleName === "vehicles" ? `${item.vehicleType || ""} · ${item.make || ""} ${item.model || ""}` :
                moduleName === "drivers" ? `${item.mobile || ""} · ${item.address || ""}` :
                `${item.transporterName || ""} · ${item.mobile || ""}`}
            </td>
            <td>{item.status || item.tripStatus || item.podStatus || (item.tripDate ? new Date(item.tripDate).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString())}</td>
          </tr>
        ))}
      </tbody></table></div>
      <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pagination.pages || 1}</span><button disabled={page >= (data.pagination.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
    </section>
  );
}

function NotificationsPage() {
  const [data, setData] = useState({ items: [], unreadCount: 0 });
  async function load() {
    const notifications = await api("/notifications");
    const items = (notifications.items || []).filter((item) => item.type === "security_alert");
    setData({
      ...notifications,
      items,
      unreadCount: items.filter((item) => !item.readAt).length
    });
  }
  useEffect(() => { load(); }, []);
  async function update(id, action) {
    await api(`/notifications/${id}`, { method: "PATCH", body: JSON.stringify({ action }) });
    await load();
  }
  async function remove(id) {
    await api(`/notifications/${id}`, { method: "DELETE" });
    await load();
  }
  async function unblock(id) {
    await api(`/blocked-emails/${id}`, { method: "DELETE" });
    await load();
  }
  return (
    <>
    <section className="panel">
      <div className="panel-head">
        <div><span className="eyebrow">Security center</span><h2>Security alerts</h2></div>
        <span className={`badge ${data.unreadCount ? "blocked" : "active"}`}>{data.unreadCount} unread</span>
      </div>
      <div className="notification-center">
        {data.items.length ? data.items.map((item) => (
          <article className={`security-notification ${item.readAt ? "read" : "unread"}`} key={item._id}>
            <div className="security-notification-icon"><AlertTriangle size={20}/></div>
            <div className="security-notification-copy">
              <div className="security-notification-title"><strong>{item.title}</strong>{item.attempts > 1 && <span>{item.attempts} attempts</span>}</div>
              <p>{item.message}</p>
              <small>{item.email || "Unknown email"} · {item.ipAddress || "Unknown IP"} · {new Date(item.createdAt).toLocaleString()}</small>
              {item.userAgent && <small className="user-agent">{item.userAgent}</small>}
            </div>
            <div className="security-notification-actions">
              {!item.readAt && <button onClick={() => update(item._id, "read")}>Mark read</button>}
              {!item.reviewedAt && item.type === "unknown_login" && <button onClick={() => update(item._id, "block_email")}>Block email</button>}
              {!item.reviewedAt && <button onClick={() => update(item._id, "review")}>Review</button>}
              {item.readAt && !item.reviewedAt && <button onClick={() => update(item._id, "unread")}>Unread</button>}
              <button className="danger-action" onClick={() => remove(item._id)}>Delete</button>
            </div>
          </article>
        )) : <div className="empty">No security notifications.</div>}
      </div>
    </section>
    </>
  );
}

function SubscriptionsPage() {
  const [data, setData] = useState({
    enabled: false,
    monthlyVehicleRate: 0,
    currency: "INR",
    rows: [],
    totals: { vehicles: 0, estimatedMonthlyCharge: 0 },
    pagination: {}
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  async function load() {
    const result = await api(`/subscription-usage?page=${page}&limit=20&search=${encodeURIComponent(search)}`);
    setData({
      enabled: Boolean(result.enabled),
      monthlyVehicleRate: result.monthlyVehicleRate || 0,
      currency: result.currency || "INR",
      rows: Array.isArray(result.rows) ? result.rows : [],
      totals: result.totals || { vehicles: 0, estimatedMonthlyCharge: 0 },
      pagination: result.pagination || {}
    });
  }
  useEffect(() => { load(); }, [page]);
  const formatMoney = (value) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: data.currency || "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
  return (
    <section className="panel subscription-panel">
      <div className="panel-head">
        <div><span className="eyebrow">Vehicle-based billing setup</span><h2>Subscription usage</h2></div>
        <span className={`badge ${data.enabled ? "active" : "blocked"}`}>{data.enabled ? "Reporting enabled" : "Reporting disabled"}</span>
      </div>
      <div className="subscription-summary">
        <article><span>Managed vehicles</span><strong>{data.totals.vehicles}</strong><small>Across loaded businesses</small></article>
        <article><span>Monthly vehicle rate</span><strong>{formatMoney(data.monthlyVehicleRate)}</strong><small>Per active vehicle</small></article>
        <article><span>Estimated monthly revenue</span><strong>{formatMoney(data.totals.estimatedMonthlyCharge)}</strong><small>Current usage estimate</small></article>
      </div>
      <div className="toolbar subscription-toolbar">
        <label className="search"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search business or owner" /></label>
        <button onClick={load}>Search</button>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Business / owner</th><th>Status</th><th>Vehicles</th><th>Rate</th><th>Estimated monthly charge</th></tr></thead><tbody>
        {data.rows.map((row) => <tr key={row.businessId}>
          <td><strong>{row.businessName}</strong><span>{row.ownerName} · {row.email}</span></td>
          <td><span className={`badge ${row.status === "active" ? "active" : "blocked"}`}>{row.status}</span></td>
          <td><strong className="vehicle-count">{row.vehicles}</strong></td>
          <td>{formatMoney(row.monthlyVehicleRate)}</td>
          <td><strong>{formatMoney(row.estimatedMonthlyCharge)}</strong></td>
        </tr>)}
      </tbody></table></div>
      <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pagination.pages || 1}</span><button disabled={page >= (data.pagination.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
      <p className="settings-note">Vehicle count includes active and non-archived fleet records. Final pricing, billing periods, discounts and payment collection can be added as the subscription module evolves.</p>
    </section>
  );
}

function SubscriptionPlansPage() {
  const [plans, setPlans] = useState([]);
  const [editing, setEditing] = useState(null);
  const empty = { name: "", code: "", description: "", truckMin: 1, truckMax: 5, monthlyPrice: 0, yearlyPrice: 0, features: [], discounts: { monthly: 0, yearly: 0 }, recommended: false, active: true, sortOrder: 0 };
  const [form, setForm] = useState(empty);
  async function load() { setPlans(await api("/subscription-plans")); }
  useEffect(() => { load(); }, []);
  async function save(event) {
    event.preventEventDefault();
    await api(editing ? `/subscription-plans/${editing}` : "/subscription-plans", {
      method: editing ? "PUT" : "POST",
      body: JSON.stringify({ ...form, features: String(form.features || "").split("\n").filter(Boolean) })
    });
    setEditing(null); setForm(empty); await load();
  }
  function edit(plan) {
    setEditing(plan._id);
    setForm({ ...plan, features: (plan.features || []).join("\n") });
  }
  return <>
    <section className="panel">
      <div className="panel-head"><div><span className="eyebrow">Plan catalogue</span><h2>{editing ? "Edit plan" : "Create plan"}</h2></div></div>
      <form className="form-grid plan-form" onSubmit={save}>
        <div className="plan-form-grid">
          <label>Plan name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required/></label>
          <label>Code<input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required/></label>
          <label className="plan-form-wide">Description<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}/></label>
          <label>Minimum vehicles<input type="number" min="1" value={form.truckMin} onChange={(e) => setForm({ ...form, truckMin: Number(e.target.value) })} required/></label>
          <label>Maximum vehicles (50 max)<input type="number" min="1" max="50" value={form.truckMax} onChange={(e) => setForm({ ...form, truckMax: Number(e.target.value) })} required/></label>
          <label>Monthly price (₹)<input type="number" min="0" value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: Number(e.target.value) })} required/></label>
          <label>Yearly price (₹)<input type="number" min="0" value={form.yearlyPrice} onChange={(e) => setForm({ ...form, yearlyPrice: Number(e.target.value) })} required/></label>
          <label>Monthly discount (%)<input type="number" min="0" max="100" value={form.discounts?.monthly ?? 0} onChange={(e) => setForm({ ...form, discounts: { ...form.discounts, monthly: Number(e.target.value) } })}/></label>
          <label>Yearly discount (%)<input type="number" min="0" max="100" value={form.discounts?.yearly ?? 0} onChange={(e) => setForm({ ...form, discounts: { ...form.discounts, yearly: Number(e.target.value) } })}/></label>
          <label className="plan-form-wide">Features (one per line)<textarea value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })}/></label>
        </div>
        <div className="plan-form-options">
          <label className="toggle"><input type="checkbox" checked={form.recommended} onChange={(e) => setForm({ ...form, recommended: e.target.checked })}/><span>Recommended plan</span></label>
          <label className="toggle"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })}/><span>Active</span></label>
          <button>{editing ? "Save plan" : "Create plan"}</button>
        </div>
      </form>
    </section>
    <section className="panel"><div className="panel-head"><h2>Subscription plans</h2></div><div className="table-wrap"><table><thead><tr><th>Plan</th><th>Vehicles</th><th>Pricing</th><th>Status</th><th>Action</th></tr></thead><tbody>{plans.map((plan) => <tr key={plan._id}><td><strong>{plan.name}</strong><span>{plan.code}</span></td><td>{plan.truckMin}–{plan.truckMax}</td><td>₹{plan.monthlyPrice} / ₹{plan.yearlyPrice}</td><td><span className={`badge ${plan.active ? "active" : "blocked"}`}>{plan.active ? "Active" : "Inactive"}</span></td><td><div className="row-actions"><button onClick={() => edit(plan)}>Edit</button><button onClick={async () => { await api(`/subscription-plans/${plan._id}/toggle`, { method: "PATCH" }); await load(); }}>{plan.active ? "Deactivate" : "Activate"}</button></div></td></tr>)}</tbody></table></div></section>
  </>;
}

function PaymentRequestsPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  async function load() { setItems(await api(`/payments${status ? `?status=${status}` : ""}`)); }
  useEffect(() => { load(); }, [status]);
  async function review(id, action) {
    const rejectionReason = action === "reject" ? window.prompt("Enter rejection reason") : "";
    if (action === "reject" && !rejectionReason) return;
    await api(`/payments/${id}`, { method: "PATCH", body: JSON.stringify({ action, rejectionReason }) });
    await load();
  }
  return <section className="panel"><div className="panel-head"><div><span className="eyebrow">Payment verification</span><h2>Payment requests</h2></div><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="under_review">Under review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
    <div className="table-wrap"><table><thead><tr><th>Business / user</th><th>Plan</th><th>Amount</th><th>UTR</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td><strong>{item.tenantId?.name}</strong><span>{item.userId?.email}</span></td><td>{item.planId?.name} · {item.billingCycle}</td><td>₹{item.amount}</td><td>{item.utr}</td><td><span className={`badge ${item.status === "approved" ? "active" : item.status === "rejected" ? "blocked" : "inactive"}`}>{item.status.replaceAll("_", " ")}</span></td><td>{item.status === "under_review" && <div className="row-actions"><button onClick={() => review(item._id, "approve")}>Approve</button><button onClick={() => review(item._id, "reject")}>Reject</button></div>}</td></tr>)}</tbody></table></div>
  </section>;
}

function PaymentSettingsPage() {
  const [settings, setSettings] = useState({ merchantName: "", paymentMethod: "upi", upiId: "", qrCodeUrl: "", paymentInstructions: "" });
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    api("/payment-settings").then((value) => setSettings((current) => ({ ...current, ...value, paymentMethod: value.paymentMethod || "upi" })));
  }, []);
  function uploadQrCode(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      window.alert("Please select an image file.");
      event.target.value = "";
      return;
    }
    if (file.size > 500 * 1024) {
      window.alert("QR image must be smaller than 500 KB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setSettings((current) => ({ ...current, qrCodeUrl: String(reader.result) }));
    reader.onerror = () => window.alert("Could not read the QR image.");
    reader.readAsDataURL(file);
  }
  async function save(event) {
    event.preventDefault();
    await api("/payment-settings", { method: "PUT", body: JSON.stringify(settings) });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }
  return <section className="panel"><div className="panel-head"><div><span className="eyebrow">UPI checkout</span><h2>Payment settings</h2></div>{saved && <span className="badge active">Saved</span>}</div><form className="form-grid" onSubmit={save}><label>Merchant name<input value={settings.merchantName} onChange={(e) => setSettings({ ...settings, merchantName: e.target.value })} required/></label><label>Payment method<select value={settings.paymentMethod} onChange={(e) => setSettings({ ...settings, paymentMethod: e.target.value })}><option value="upi">UPI</option><option value="qr">QR code</option></select></label>{settings.paymentMethod === "upi" ? <label>UPI ID<input value={settings.upiId} onChange={(e) => setSettings({ ...settings, upiId: e.target.value })} required/></label> : <><label>QR code URL or data URL<input value={settings.qrCodeUrl} onChange={(e) => setSettings({ ...settings, qrCodeUrl: e.target.value })}/></label><label>Upload QR code image<input type="file" accept="image/*" onChange={uploadQrCode}/></label>{settings.qrCodeUrl && <div><span>Current QR preview</span><img src={settings.qrCodeUrl} alt="Payment QR code" style={{ width: "180px", maxWidth: "100%", marginTop: "8px", display: "block" }}/></div>}</>}<label>Payment instructions<textarea value={settings.paymentInstructions} onChange={(e) => setSettings({ ...settings, paymentInstructions: e.target.value })}/></label><button>Save payment settings</button></form></section>;
}

function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { api("/settings").then(setSettings); }, []);
  async function save(event) {
    event.preventDefault();
    await api("/settings", { method: "PUT", body: JSON.stringify(settings) });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }
  if (!settings) return <div className="empty">Loading global settings…</div>;
  const toggles = [
    ["allowRegistration", "Allow new registrations"],
    ["vehiclesEnabled", "Vehicles module"],
    ["tripsEnabled", "Trips module"],
    ["driversEnabled", "Drivers module"],
    ["transportersEnabled", "Transporters / parties module"],
    ["financialsEnabled", "Financials and reports"],
    ["announcementsEnabled", "User announcements"]
  ];
  return (
    <>
    <OwnerAccountSection />
    <section className="panel">
      <div className="panel-head"><div><span className="eyebrow">System-wide controls</span><h2>Global software settings</h2></div>{saved && <span className="badge active">Saved</span>}</div>
      <form className="form-grid" onSubmit={save}>
        <label>System name<input value={settings.systemName} onChange={(e) => setSettings({ ...settings, systemName: e.target.value })} required /></label>
        <label>Support email<input type="email" value={settings.supportEmail || ""} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} /></label>
        <label>Support phone<input value={settings.supportPhone || ""} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} /></label>
        <label>Free trial duration (days)<input type="number" min="1" max="365" value={settings.trialDurationDays ?? 7} onChange={(e) => setSettings({ ...settings, trialDurationDays: Number(e.target.value) })} /></label>
        <div className="settings-divider"><span className="eyebrow">Vehicle-based subscription setup</span></div>
        <label className="toggle"><input type="checkbox" checked={Boolean(settings.vehicleSubscriptionEnabled)} onChange={(e) => setSettings({ ...settings, vehicleSubscriptionEnabled: e.target.checked })} /><span>Enable vehicle-based subscription reporting</span></label>
        <label>Monthly charge per vehicle (INR)<input type="number" min="0" step="1" value={settings.monthlyVehicleRate ?? 0} onChange={(e) => setSettings({ ...settings, monthlyVehicleRate: Number(e.target.value) })} /></label>
        <p className="settings-note">The panel calculates estimated monthly charges from active, non-archived vehicles. Payment collection is not enabled.</p>
        <div className="settings-toggles">{toggles.map(([key, label]) => (
          <label className="toggle" key={key}><input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} /><span>{label}</span></label>
        ))}</div>
        <button>Save global settings</button>
      </form>
    </section>
    </>
  );
}

function OwnerAccountSection() {
  const [form, setForm] = useState({ currentPassword: "", email: "", newPassword: "", confirmPassword: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function save(event) {
    event.preventDefault();
    setMessage(""); setError("");
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    try {
      await api("/auth/account", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          email: form.email || undefined,
          newPassword: form.newPassword || undefined
        })
      });
      setForm({ currentPassword: "", email: "", newPassword: "", confirmPassword: "" });
      setMessage("Owner credentials updated. Please sign in again.");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <section className="panel">
      <div className="panel-head"><div><span className="eyebrow">Owner security</span><h2>Change login email or password</h2></div></div>
      <form className="form-grid" onSubmit={save}>
        {error && <div className="alert">{error}</div>}
        {message && <div className="badge active">{message}</div>}
        <label>Current password<input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required autoComplete="current-password" /></label>
        <label>New email (optional)<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
        <label>New password (optional)<input type="password" minLength={8} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} autoComplete="new-password" /></label>
        <label>Confirm new password<input type="password" minLength={8} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} autoComplete="new-password" /></label>
        <button>Update owner credentials</button>
      </form>
    </section>
  );
}

function AuditPage() {
  const [items, setItems] = useState([]);
  useEffect(() => { api("/audit").then(setItems); }, []);
  return (
    <section className="panel">
      <div className="panel-head"><div><span className="eyebrow">Immutable owner trail</span><h2>Administrative audit logs</h2></div></div>
      <div className="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>
        {items.map((item) => <tr key={item._id}><td>{new Date(item.createdAt).toLocaleString()}</td><td>{item.actorEmail}</td><td>{item.action.replaceAll("_", " ")}</td><td>{item.targetType} · {item.targetId}</td><td><code>{JSON.stringify(item.details || {})}</code></td></tr>)}
      </tbody></table></div>
    </section>
  );
}

function UsersPage() {
  const [data, setData] = useState({ users: [], pagination: {} });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState(null);
  async function load() {
    setData(await api(`/users?page=${page}&limit=20&search=${encodeURIComponent(search)}&status=${status}`));
  }
  useEffect(() => { load(); }, [page, status]);
  async function action(id, action) {
    await api(`/users/${id}/action`, { method: "POST", body: JSON.stringify({ action }) });
    await load();
  }
  return (
    <section className="panel">
      <div className="panel-head"><div><span className="eyebrow">Tenant accounts</span><h2>User management</h2></div>
        <div className="toolbar"><label className="search"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or mobile" /></label><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="blocked">Blocked</option></select><button onClick={load}>Search</button></div>
      </div>
      {details && <div className="user-details">
        <div><span className="eyebrow">Account details</span><h3>{details.user.name}</h3><p>{details.user.email} · {details.user.mobile}</p></div>
        <button onClick={() => setDetails(null)}>Close</button>
        <div className="detail-grid">
          <div><strong>Registered</strong><span>{new Date(details.user.createdAt).toLocaleString()}</span></div>
          <div><strong>Last login</strong><span>{details.user.lastLoginAt ? new Date(details.user.lastLoginAt).toLocaleString() : "Never"}</span></div>
          <div><strong>Last activity</strong><span>{details.user.lastActivityAt ? new Date(details.user.lastActivityAt).toLocaleString() : "No activity"}</span></div>
          <div><strong>Active sessions</strong><span>{details.sessions.filter((session) => !session.revokedAt).length}</span></div>
        </div>
        <div className="detail-usage">{details.usage.map((item) => <div key={String(item.tenantId?._id || item.tenantId)}><strong>{item.tenantId?.name || "Business"}</strong><span>{item.vehicles} vehicles · {item.trips} trips · {item.drivers} drivers · {item.transporters} parties</span></div>)}</div>
      </div>}
      <div className="table-wrap"><table><thead><tr><th>User</th><th>Business</th><th>Status</th><th>Last login</th><th>Actions</th></tr></thead><tbody>
        {data.users.map((u) => <tr key={u._id}><td><strong>{u.name}</strong><span>{u.email}</span></td><td>{u.business?.name || "—"}</td><td><span className={`badge ${u.accountStatus}`}>{u.accountStatus}</span></td><td>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}<span>Activity: {u.lastActivityAt ? new Date(u.lastActivityAt).toLocaleString() : "No activity"}</span></td><td className="row-actions">
          {u.accountStatus === "blocked" ? <button onClick={() => action(u._id, "unblock")}>Unblock</button> : <button onClick={() => action(u._id, "block")}>Block</button>}
          <button onClick={() => action(u._id, u.accountStatus === "inactive" ? "activate" : "deactivate")}>{u.accountStatus === "inactive" ? "Activate" : "Deactivate"}</button>
          <button onClick={() => action(u._id, "force_logout")}>Force logout</button>
          <button onClick={async () => {
            const result = await api(`/users/${u._id}/sessions`);
            window.alert(result.sessions.length
              ? result.sessions.map((s) => `${s.ipAddress || "Unknown IP"} · ${new Date(s.lastSeenAt).toLocaleString()}`).join("\n")
              : "No active sessions.");
          }}>Sessions</button>
          <button onClick={async () => setDetails(await api(`/users/${u._id}`))}>Details</button>
        </td></tr>)}
      </tbody></table></div>
      <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {data.pagination.pages || 1}</span><button disabled={page >= (data.pagination.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
    </section>
  );
}

function ActivityPage() {
  const [data, setData] = useState({ items: [] });
  useEffect(() => { api("/activity").then(setData); }, []);
  return <section className="panel"><div className="panel-head"><h2>Login history</h2></div><div className="table-wrap"><table><thead><tr><th>User</th><th>Result</th><th>Reason</th><th>IP</th><th>Time</th></tr></thead><tbody>{data.items.map((i) => <tr key={i._id}><td>{i.userId?.name || i.email}</td><td><span className={`badge ${i.success ? "active" : "blocked"}`}>{i.success ? "Success" : "Failed"}</span></td><td>{i.reason || "—"}</td><td>{i.ipAddress || "—"}</td><td>{new Date(i.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div></section>;
}

function MaintenancePage() {
  const [value, setValue] = useState({ enabled: false, message: "" });
  useEffect(() => { api("/maintenance").then(setValue); }, []);
  async function save(event) {
    event.preventDefault();
    await api("/maintenance", { method: "PUT", body: JSON.stringify(value) });
  }
  return <section className="panel"><div className="panel-head"><h2>Maintenance mode</h2><span className={`badge ${value.enabled ? "blocked" : "active"}`}>{value.enabled ? "Enabled" : "Disabled"}</span></div>
    <form className="form-grid" onSubmit={save}><label className="toggle"><input type="checkbox" checked={value.enabled} onChange={(e) => setValue({ ...value, enabled: e.target.checked })} /><span>Enable maintenance for all users</span></label><label>Maintenance message<textarea value={value.message} onChange={(e) => setValue({ ...value, message: e.target.value })} required /></label><label>Expected completion (optional)<input type="datetime-local" value={value.expectedCompletionAt ? value.expectedCompletionAt.slice(0, 16) : ""} onChange={(e) => setValue({ ...value, expectedCompletionAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label><button>Save maintenance settings</button></form>
  </section>;
}

function AnnouncementsPage() {
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: "", body: "", type: "notice", published: false, startAt: null, expiresAt: null });
  async function load() { setItems(await api("/announcements")); }
  useEffect(() => { load(); }, []);
  async function save(event) {
    event.preventDefault();
    await api(editingId ? `/announcements/${editingId}` : "/announcements", {
      method: editingId ? "PUT" : "POST",
      body: JSON.stringify(form)
    });
    setEditingId(null);
    setForm({ title: "", body: "", type: "notice", published: false, startAt: null, expiresAt: null });
    await load();
  }
  async function remove(id) { await api(`/announcements/${id}`, { method: "DELETE" }); await load(); }
  function edit(item) {
    setEditingId(item._id);
    setForm({
      title: item.title,
      body: item.body,
      type: item.type,
      published: item.published,
      startAt: item.startAt || null,
      expiresAt: item.expiresAt || null
    });
  }
  return <><section className="panel"><div className="panel-head"><h2>{editingId ? "Edit announcement" : "Create announcement"}</h2></div><form className="form-grid" onSubmit={save}><label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label><label>Type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="notice">Notice</option><option value="news">News</option><option value="update">Update</option></select></label><label>Message<textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required /></label><label>Start date (optional)<input type="datetime-local" value={form.startAt ? form.startAt.slice(0, 16) : ""} onChange={(e) => setForm({ ...form, startAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label><label>Expiry date (optional)<input type="datetime-local" value={form.expiresAt ? form.expiresAt.slice(0, 16) : ""} onChange={(e) => setForm({ ...form, expiresAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label><label className="toggle"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /><span>Published</span></label><button>{editingId ? "Save changes" : "Create announcement"}</button></form></section>
    <section className="panel"><div className="panel-head"><h2>All announcements</h2></div><div className="announcement-list">{items.map((item) => <article key={item._id}><div><span className={`badge ${item.published ? "active" : "blocked"}`}>{item.published ? "Published" : "Draft"}</span><h3>{item.title}</h3><p>{item.body}</p></div><div className="row-actions"><button onClick={() => edit(item)}>Edit</button><button onClick={async () => { await api(`/announcements/${item._id}`, { method: "PUT", body: JSON.stringify({ ...item, published: !item.published, createdBy: undefined }) }); await load(); }}>{item.published ? "Unpublish" : "Publish"}</button><button onClick={() => remove(item._id)}>Delete</button></div></article>)}</div></section></>;
}

const rootElement = document.getElementById("root");
const existingRoot = rootElement.__reactRoot;
if (existingRoot) {
  existingRoot.render(<React.StrictMode><App /></React.StrictMode>);
} else {
  rootElement.__reactRoot = createRoot(rootElement);
  rootElement.__reactRoot.render(<React.StrictMode><App /></React.StrictMode>);
}
