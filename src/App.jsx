import { useState, useEffect } from "react";
import { supabase } from "./supabase";

// ── Constants ─────────────────────────────────────────────────────────────────
const RED = "#C0111F";
const LIGHT_RED = "#f8e8e9";
const WHITE = "#FFFFFF";
const GRAY = "#f4f4f5";
const BORDER = "#e5e7eb";
const TEXT = "#1a1a1a";
const MUTED = "#6b7280";
const FF = "'DM Sans', sans-serif";

const ACTIVE_STATUSES = [
  "Open","Contacted","Measurement Scheduled","Measurement Complete",
  "Quotation Sent","Production Confirmed","Production in Process","Production Complete",
  "Shipped","Installation in Process","Installation Complete",
  "Service Confirmed","Service in Process","Service Complete","Payment Received",
];

const ALL_STATUSES = [
  ...ACTIVE_STATUSES, "Completed and Closed", "Closed (No Sale)",
];

const INSTALLATION_STATUSES = [
  "Open","Contacted","Measurement Scheduled","Measurement Complete",
  "Quotation Sent","Production Confirmed","Production in Process","Production Complete",
  "Shipped","Installation in Process","Installation Complete",
  "Payment Received","Completed and Closed","Closed (No Sale)",
];
const ASSEMBLY_STATUSES = [
  "Open","Contacted","Measurement Scheduled","Measurement Complete",
  "Quotation Sent","Production Confirmed","Production in Process","Production Complete",
  "Shipped","Payment Received","Completed and Closed","Closed (No Sale)",
];
const SERVICE_STATUSES = [
  "Open","Contacted","Quotation Sent","Service Confirmed",
  "Service in Process","Service Complete","Payment Received","Completed and Closed","Closed (No Sale)",
];

const STATUS_COLORS = {
  "Open": { bg: "#e0f2fe", text: "#0369a1" },
  "Contacted": { bg: "#f0fdf4", text: "#15803d" },
  "Measurement Scheduled": { bg: "#fef9c3", text: "#854d0e" },
  "Measurement Complete": { bg: "#fef3c7", text: "#92400e" },
  "Quotation Sent": { bg: "#ede9fe", text: "#5b21b6" },
  "Production Confirmed": { bg: "#fce7f3", text: "#9d174d" },
  "Production in Process": { bg: "#fee2e2", text: "#991b1b" },
  "Production Complete": { bg: "#dcfce7", text: "#14532d" },
  "Shipped": { bg: "#e0f2fe", text: "#075985" },
  "Installation in Process": { bg: "#ffedd5", text: "#9a3412" },
  "Installation Complete": { bg: "#d1fae5", text: "#065f46" },
  "Service Confirmed": { bg: "#e0f7fa", text: "#0e7490" },
  "Service in Process": { bg: "#b2ebf2", text: "#006064" },
  "Service Complete": { bg: "#e0f2f1", text: "#00695c" },
  "Payment Received": { bg: "#bbf7d0", text: "#14532d" },
  "Completed and Closed": { bg: "#1a1a1a", text: "#ffffff" },
  "Closed (No Sale)": { bg: "#fee2e2", text: "#7f1d1d" },
};

const ORDER_TYPE_COLORS = {
  "Installation": { bg: LIGHT_RED, text: RED },
  "Assembly": { bg: "#e0f2fe", text: "#0369a1" },
  "Service": { bg: "#e0f7fa", text: "#0e7490" },
};

const LEAD_SOURCES = ["Referral", "Social Media", "Walk-in", "Website", "Phone", "Other"];
const ORDER_TYPES = ["Installation", "Assembly", "Service"];
const PRIORITIES = ["High", "Medium", "Low"];

function getStatuses(t) {
  if (t === "Assembly") return ASSEMBLY_STATUSES;
  if (t === "Service") return SERVICE_STATUSES;
  return INSTALLATION_STATUSES;
}

// ── UI Helpers ────────────────────────────────────────────────────────────────
function Badge({ label, colorMap }) {
  const c = colorMap?.[label] || { bg: GRAY, text: MUTED };
  return (
    <span style={{ background: c.bg, color: c.text, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", fontFamily: FF }}>
      {label}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF }}>{label}</label>
      {children}
    </div>
  );
}

function Inp({ label, required, error, ...props }) {
  return (
    <Field label={label}>
      <input
        {...props}
        style={{ border: `1.5px solid ${error ? RED : BORDER}`, borderRadius: 12, padding: "14px 16px", fontSize: 16, fontFamily: FF, color: TEXT, background: WHITE, outline: "none", width: "100%", ...props.style }}
        onFocus={e => (e.target.style.borderColor = RED)}
        onBlur={e => (e.target.style.borderColor = error ? RED : BORDER)}
      />
      {error && <span style={{ color: RED, fontSize: 12, fontFamily: FF }}>{error}</span>}
    </Field>
  );
}

function Sel({ label, required, error, children, ...props }) {
  return (
    <Field label={label}>
      <select
        {...props}
        style={{ border: `1.5px solid ${error ? RED : BORDER}`, borderRadius: 12, padding: "14px 16px", fontSize: 16, fontFamily: FF, color: TEXT, background: WHITE, outline: "none", width: "100%", appearance: "none", ...props.style }}
        onFocus={e => (e.target.style.borderColor = RED)}
        onBlur={e => (e.target.style.borderColor = error ? RED : BORDER)}
      >
        {children}
      </select>
      {error && <span style={{ color: RED, fontSize: 12, fontFamily: FF }}>{error}</span>}
    </Field>
  );
}

function Btn({ children, variant = "primary", ...props }) {
  const styles = {
    primary: { background: RED, color: WHITE, border: "none" },
    secondary: { background: WHITE, color: TEXT, border: `1.5px solid ${BORDER}` },
    ghost: { background: "transparent", color: RED, border: `1.5px solid ${RED}` },
    green: { background: "#15803d", color: WHITE, border: "none" },
  };
  return (
    <button
      {...props}
      style={{ ...styles[variant], padding: "16px 24px", borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: FF, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: props.disabled ? 0.6 : 1, ...props.style }}
    >
      {children}
    </button>
  );
}

// ── Screen: Login ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email || !password) { setError("Please enter email and password"); return; }
    setError(""); setLoading(true);
    const { error: e } = await supabase.auth.signInWithPassword({ email, password });
    if (e) { setError(e.message); setLoading(false); return; }
    onLogin();
  };

  return (
    <div style={{ minHeight: "100dvh", background: RED, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ width: 72, height: 72, background: WHITE, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <span style={{ color: RED, fontFamily: "'DM Sans', sans-serif", fontWeight: 800, fontSize: 36 }}>B</span>
          </div>
          <div style={{ color: WHITE, fontWeight: 800, fontSize: 28, fontFamily: FF, letterSpacing: 2 }}>BULWARKS</div>
          <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, fontFamily: FF, marginTop: 4 }}>Field App</div>
        </div>

        {/* Card */}
        <div style={{ background: WHITE, borderRadius: 24, padding: 28 }}>
          {error && (
            <div style={{ background: LIGHT_RED, border: `1px solid ${RED}`, borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 14, fontFamily: FF, color: RED }}>
              {error}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 20 }}>
            <Inp label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
            <Inp label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
          </div>
          <Btn onClick={login} disabled={loading}>{loading ? "Signing in…" : "Sign In"}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── Screen: Home ──────────────────────────────────────────────────────────────
function HomeScreen({ profile, onAddEnquiry, onEnquiryList, onSignOut }) {
  return (
    <div style={{ minHeight: "100dvh", background: "#f9fafb", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: RED, padding: "20px 24px 24px", paddingTop: "calc(20px + env(safe-area-inset-top))" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ background: WHITE, borderRadius: 10, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ color: RED, fontWeight: 800, fontSize: 18, fontFamily: FF }}>B</span>
            </div>
            <div>
              <div style={{ color: WHITE, fontWeight: 800, fontSize: 18, fontFamily: FF, letterSpacing: 1 }}>BULWARKS</div>
              <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: FF }}>Field App</div>
            </div>
          </div>
          <button onClick={onSignOut} style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)", color: WHITE, padding: "8px 14px", borderRadius: 10, fontSize: 13, fontFamily: FF, fontWeight: 600, cursor: "pointer" }}>
            Sign out
          </button>
        </div>
        <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 14, fontFamily: FF, marginTop: 12 }}>
          Welcome, <strong>{profile?.full_name || "User"}</strong>
        </div>
      </div>

      {/* Main buttons */}
      <div style={{ flex: 1, padding: 24, display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
        <button onClick={onAddEnquiry} style={{
          background: WHITE, border: `2px solid ${RED}`, borderRadius: 20, padding: "32px 24px",
          cursor: "pointer", textAlign: "left", boxShadow: "0 4px 16px rgba(192,17,31,0.12)",
          transition: "transform 0.1s",
        }}
          onTouchStart={e => (e.currentTarget.style.transform = "scale(0.98)")}
          onTouchEnd={e => (e.currentTarget.style.transform = "scale(1)")}
        >
          <div style={{ fontSize: 36, marginBottom: 12 }}>✏️</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: RED, fontFamily: FF, marginBottom: 6 }}>Add New Enquiry</div>
          <div style={{ fontSize: 14, color: MUTED, fontFamily: FF }}>Create a new customer enquiry</div>
        </button>

        <button onClick={onEnquiryList} style={{
          background: RED, border: "none", borderRadius: 20, padding: "32px 24px",
          cursor: "pointer", textAlign: "left", boxShadow: "0 4px 16px rgba(192,17,31,0.3)",
          transition: "transform 0.1s",
        }}
          onTouchStart={e => (e.currentTarget.style.transform = "scale(0.98)")}
          onTouchEnd={e => (e.currentTarget.style.transform = "scale(1)")}
        >
          <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: WHITE, fontFamily: FF, marginBottom: 6 }}>Enquiry List</div>
          <div style={{ fontSize: 14, color: "rgba(255,255,255,0.75)", fontFamily: FF }}>View all active enquiries</div>
        </button>
      </div>
    </div>
  );
}

// ── Screen: Add Enquiry (Phone Lookup) ────────────────────────────────────────
function AddEnquiryScreen({ onBack, onSuccess, customers, team }) {
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const [found, setFound] = useState(null);
  const [cForm, setCForm] = useState({ name: "", phone: "", area: "", lead_source: "" });
  const [cErr, setCErr] = useState({});
  const [eForm, setEForm] = useState({
    enquiry_date: new Date().toISOString().slice(0, 10),
    order_type: "Installation", status: "Open", priority: "Medium",
    contacted_by: "", notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const lookup = () => {
    const p = phone.trim();
    if (!p) { setPhoneErr("Phone number is required"); return; }
    const ex = customers.find(c => c.phone === p);
    if (ex) { setFound(ex); setStep("confirm"); }
    else { setCForm(f => ({ ...f, phone: p })); setStep("newcustomer"); }
  };

  const saveNewCust = () => {
    const e = {};
    if (!cForm.name.trim()) e.name = "Name is required";
    if (!cForm.phone.trim()) e.phone = "Phone is required";
    if (Object.keys(e).length) { setCErr(e); return; }
    setFound({ ...cForm, id: "__new__" });
    setStep("enquiry");
  };

  const saveEnquiry = async () => {
    setSaving(true);
    try {
      let custId = found.id;
      if (found.id === "__new__") {
        const { data, error } = await supabase.from("customers").insert({
          name: found.name, phone: found.phone,
          area: found.area || null, lead_source: found.lead_source || null,
        }).select().single();
        if (error) { showToast("Error: " + error.message); setSaving(false); return; }
        custId = data.id;
      }
      const { error } = await supabase.from("enquiries").insert({
        customer_id: custId,
        enquiry_date: eForm.enquiry_date,
        order_type: eForm.order_type,
        status: eForm.status,
        priority: eForm.priority,
        contacted_by: eForm.contacted_by || null,
        notes: eForm.notes || null,
      });
      if (error) { showToast("Error: " + error.message); setSaving(false); return; }
      showToast("Enquiry saved! ✅");
      setTimeout(() => onSuccess(), 1200);
    } catch (err) {
      showToast("Something went wrong"); setSaving(false);
    }
  };

  const statuses = getStatuses(eForm.order_type);

  return (
    <div style={{ minHeight: "100dvh", background: "#f9fafb", display: "flex", flexDirection: "column" }}>
      {toast && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: TEXT, color: WHITE, padding: "12px 24px", borderRadius: 12, fontFamily: FF, fontSize: 14, fontWeight: 600, boxShadow: "0 4px 16px rgba(0,0,0,0.2)", whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ background: RED, padding: "16px 20px", paddingTop: "calc(16px + env(safe-area-inset-top))", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={onBack} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: WHITE, width: 36, height: 36, borderRadius: 10, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
        <div style={{ color: WHITE, fontWeight: 800, fontSize: 18, fontFamily: FF }}>
          {step === "phone" && "New Enquiry"}
          {step === "confirm" && "Customer Found"}
          {step === "newcustomer" && "New Customer"}
          {step === "enquiry" && "Enquiry Details"}
        </div>
      </div>

      <div style={{ flex: 1, padding: 20, overflowY: "auto", paddingBottom: "calc(24px + env(safe-area-inset-bottom))" }}>

        {/* Step: Phone lookup */}
        {step === "phone" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <p style={{ color: MUTED, fontFamily: FF, fontSize: 14, margin: 0 }}>Enter the customer's phone number to search or create new.</p>
            <Inp label="Phone Number *" type="tel" value={phone} error={phoneErr}
              onChange={e => { setPhone(e.target.value); setPhoneErr(""); }}
              onKeyDown={e => e.key === "Enter" && lookup()} placeholder="e.g. 9876543210" />
            <Btn onClick={lookup}>Search →</Btn>
          </div>
        )}

        {/* Step: Confirm existing customer */}
        {step === "confirm" && found && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ background: WHITE, borderRadius: 16, padding: 20, border: `2px solid ${RED}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: RED, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: FF, marginBottom: 8 }}>Customer Found</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: TEXT, fontFamily: FF }}>{found.name}</div>
              <div style={{ fontSize: 14, color: MUTED, fontFamily: FF, marginTop: 4 }}>{found.phone}{found.area ? ` · ${found.area}` : ""}</div>
              {found.lead_source && <div style={{ fontSize: 13, color: MUTED, fontFamily: FF, marginTop: 2 }}>{found.lead_source}</div>}
            </div>
            <p style={{ color: TEXT, fontFamily: FF, fontSize: 15, margin: 0 }}>Create a new enquiry for this customer?</p>
            <Btn onClick={() => setStep("enquiry")}>Yes, New Enquiry →</Btn>
            <Btn variant="secondary" onClick={() => setStep("phone")}>← Different Number</Btn>
          </div>
        )}

        {/* Step: New customer form */}
        {step === "newcustomer" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <p style={{ color: MUTED, fontFamily: FF, fontSize: 14, margin: 0 }}>No customer found. Fill in their details.</p>
            <Inp label="Customer Name *" value={cForm.name} error={cErr.name}
              onChange={e => setCForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" />
            <Inp label="Phone Number *" type="tel" value={cForm.phone} error={cErr.phone}
              onChange={e => setCForm(f => ({ ...f, phone: e.target.value }))} />
            <Inp label="Location / Area" value={cForm.area}
              onChange={e => setCForm(f => ({ ...f, area: e.target.value }))} placeholder="e.g. Coimbatore" />
            <Sel label="Lead Source" value={cForm.lead_source}
              onChange={e => setCForm(f => ({ ...f, lead_source: e.target.value }))}>
              <option value="">— Select —</option>
              {LEAD_SOURCES.map(s => <option key={s}>{s}</option>)}
            </Sel>
            <Btn onClick={saveNewCust}>Save & Continue →</Btn>
            <Btn variant="secondary" onClick={() => setStep("phone")}>← Back</Btn>
          </div>
        )}

        {/* Step: Enquiry details */}
        {step === "enquiry" && found && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Customer banner */}
            <div style={{ background: LIGHT_RED, borderRadius: 14, padding: "14px 16px", borderLeft: `4px solid ${RED}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: RED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF }}>Customer</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: TEXT, fontFamily: FF }}>{found.name}</div>
              <div style={{ fontSize: 13, color: MUTED, fontFamily: FF }}>{found.phone}{found.area ? ` · ${found.area}` : ""}</div>
            </div>

            <Inp label="Enquiry Date" type="date" value={eForm.enquiry_date}
              onChange={e => setEForm(f => ({ ...f, enquiry_date: e.target.value }))} />

            <Sel label="Order Type" value={eForm.order_type}
              onChange={e => setEForm(f => ({ ...f, order_type: e.target.value, status: "Open" }))}>
              {ORDER_TYPES.map(t => <option key={t}>{t}</option>)}
            </Sel>

            <Sel label="Status" value={eForm.status}
              onChange={e => setEForm(f => ({ ...f, status: e.target.value }))}>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </Sel>

            <Sel label="Priority" value={eForm.priority}
              onChange={e => setEForm(f => ({ ...f, priority: e.target.value }))}>
              {PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </Sel>

            <Sel label="Contacted By" value={eForm.contacted_by}
              onChange={e => setEForm(f => ({ ...f, contacted_by: e.target.value }))}>
              <option value="">— Select —</option>
              {team.map(n => <option key={n} value={n}>{n}</option>)}
            </Sel>

            <Field label="Notes">
              <textarea value={eForm.notes} onChange={e => setEForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Any notes…"
                style={{ border: `1.5px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px", fontSize: 16, fontFamily: FF, color: TEXT, background: WHITE, outline: "none", resize: "none", height: 100, width: "100%" }}
                onFocus={e => (e.target.style.borderColor = RED)}
                onBlur={e => (e.target.style.borderColor = BORDER)}
              />
            </Field>

            <Btn onClick={saveEnquiry} disabled={saving}>{saving ? "Saving…" : "Save Enquiry ✓"}</Btn>
            <Btn variant="secondary" onClick={() => setStep(found.id === "__new__" ? "newcustomer" : "confirm")}>← Back</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Screen: Enquiry List ──────────────────────────────────────────────────────
function EnquiryListScreen({ onBack, enquiries, customers }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const custMap = Object.fromEntries(customers.map(c => [c.id, c]));

  const active = enquiries
    .filter(e => !["Completed and Closed", "Closed (No Sale)"].includes(e.status))
    .filter(e => {
      if (!search) return true;
      const c = custMap[e.customer_id] || {};
      const q = search.toLowerCase();
      return c.name?.toLowerCase().includes(q) || c.phone?.includes(q) || c.area?.toLowerCase().includes(q) || e.status?.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const ad = a.enquiry_date || a.created_at || "";
      const bd = b.enquiry_date || b.created_at || "";
      return bd.localeCompare(ad);
    });

  const fmt = d => d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

  if (selected) {
    const c = custMap[selected.customer_id] || {};
    return (
      <div style={{ minHeight: "100dvh", background: "#f9fafb", display: "flex", flexDirection: "column" }}>
        <div style={{ background: RED, padding: "16px 20px", paddingTop: "calc(16px + env(safe-area-inset-top))", display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setSelected(null)} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: WHITE, width: 36, height: 36, borderRadius: 10, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ color: WHITE, fontWeight: 800, fontSize: 18, fontFamily: FF }}>Enquiry Detail</div>
        </div>
        <div style={{ padding: 20, overflowY: "auto", paddingBottom: "calc(24px + env(safe-area-inset-bottom))" }}>
          {/* Status badges */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
            <Badge label={selected.status} colorMap={STATUS_COLORS} />
            <Badge label={selected.order_type} colorMap={ORDER_TYPE_COLORS} />
            <Badge label={selected.priority} colorMap={{ High: { bg: "#fee2e2", text: "#991b1b" }, Medium: { bg: "#fef9c3", text: "#854d0e" }, Low: { bg: "#f0fdf4", text: "#15803d" } }} />
          </div>

          {/* Customer */}
          <div style={{ background: WHITE, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF, marginBottom: 8 }}>Customer</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: TEXT, fontFamily: FF }}>{c.name}</div>
            <div style={{ fontSize: 15, color: MUTED, fontFamily: FF, marginTop: 4 }}>{c.phone}</div>
            {c.area && <div style={{ fontSize: 14, color: MUTED, fontFamily: FF }}>{c.area}</div>}
            {c.lead_source && <div style={{ fontSize: 13, color: MUTED, fontFamily: FF, marginTop: 4 }}>📌 {c.lead_source}</div>}
          </div>

          {/* Enquiry details */}
          <div style={{ background: WHITE, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF, marginBottom: 16 }}>Enquiry Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {[
                ["Enquiry Date", fmt(selected.enquiry_date)],
                ["Order Type", selected.order_type],
                ["Priority", selected.priority],
                ["Contacted By", selected.contacted_by || "—"],
                ["Measured By", selected.measured_by || "—"],
                ["Quoted By", selected.quoted_by || "—"],
                ["Installed By", selected.installed_by || "—"],
              ].map(([lbl, val]) => (
                <div key={lbl}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.05em", fontFamily: FF }}>{lbl}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: TEXT, fontFamily: FF, marginTop: 2 }}>{val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Financial */}
          {(selected.quotation_amount || selected.payment_received) && (
            <div style={{ background: WHITE, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF, marginBottom: 16 }}>Financials</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {selected.quotation_amount && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, fontFamily: FF, textTransform: "uppercase", letterSpacing: "0.05em" }}>Quotation</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: TEXT, fontFamily: FF, marginTop: 2 }}>{Number(selected.quotation_amount).toLocaleString()}</div>
                  </div>
                )}
                {selected.quotation_quantity && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, fontFamily: FF, textTransform: "uppercase", letterSpacing: "0.05em" }}>Sqft</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: TEXT, fontFamily: FF, marginTop: 2 }}>{Number(selected.quotation_quantity).toLocaleString()}</div>
                  </div>
                )}
                {selected.payment_received != null && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#15803d", fontFamily: FF, textTransform: "uppercase", letterSpacing: "0.05em" }}>Received</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#15803d", fontFamily: FF, marginTop: 2 }}>{Number(selected.payment_received).toLocaleString()}</div>
                  </div>
                )}
                {selected.quotation_amount && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: RED, fontFamily: FF, textTransform: "uppercase", letterSpacing: "0.05em" }}>To Receive</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: RED, fontFamily: FF, marginTop: 2 }}>{(Number(selected.quotation_amount) - Number(selected.payment_received || 0)).toLocaleString()}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dates */}
          {(selected.next_contact_date || selected.planned_measurement_date || selected.planned_production_date || selected.planned_installation_date || selected.planned_service_date) && (
            <div style={{ background: WHITE, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF, marginBottom: 16 }}>Key Dates</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {[
                  ["Next Contact", selected.next_contact_date],
                  ["Measurement", selected.planned_measurement_date],
                  ["Production", selected.planned_production_date],
                  ["Installation", selected.planned_installation_date],
                  ["Service", selected.planned_service_date],
                ].filter(([, v]) => v).map(([lbl, val]) => (
                  <div key={lbl}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, fontFamily: FF, textTransform: "uppercase", letterSpacing: "0.05em" }}>{lbl}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: TEXT, fontFamily: FF, marginTop: 2 }}>{fmt(val)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {selected.notes && (
            <div style={{ background: WHITE, borderRadius: 16, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", borderLeft: `4px solid ${RED}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: FF, marginBottom: 8 }}>Notes</div>
              <div style={{ fontSize: 15, color: TEXT, fontFamily: FF, lineHeight: 1.6 }}>{selected.notes}</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100dvh", background: "#f9fafb", display: "flex", flexDirection: "column" }}>
      <div style={{ background: RED, padding: "16px 20px 20px", paddingTop: "calc(16px + env(safe-area-inset-top))" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <button onClick={onBack} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: WHITE, width: 36, height: 36, borderRadius: 10, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ color: WHITE, fontWeight: 800, fontSize: 18, fontFamily: FF }}>Enquiry List</div>
          <div style={{ marginLeft: "auto", background: "rgba(255,255,255,0.2)", borderRadius: 10, padding: "4px 12px" }}>
            <span style={{ color: WHITE, fontSize: 13, fontWeight: 700, fontFamily: FF }}>{active.length}</span>
          </div>
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search name, phone, area, status…"
          style={{ width: "100%", border: "none", borderRadius: 12, padding: "12px 16px", fontSize: 15, fontFamily: FF, outline: "none", color: TEXT, background: WHITE }} />
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px", paddingBottom: "calc(16px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 12 }}>
        {active.length === 0 && (
          <div style={{ textAlign: "center", padding: "60px 24px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
            <div style={{ color: MUTED, fontFamily: FF, fontSize: 16, fontWeight: 600 }}>No active enquiries found</div>
          </div>
        )}
        {active.map(enq => {
          const c = custMap[enq.customer_id] || {};
          const sc = STATUS_COLORS[enq.status] || { bg: GRAY, text: MUTED };
          const oc = ORDER_TYPE_COLORS[enq.order_type] || { bg: GRAY, text: MUTED };
          return (
            <button key={enq.id} onClick={() => setSelected(enq)} style={{
              background: WHITE, border: `1.5px solid ${BORDER}`, borderRadius: 16,
              padding: 16, cursor: "pointer", textAlign: "left", width: "100%",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)", transition: "transform 0.1s",
            }}
              onTouchStart={e => (e.currentTarget.style.transform = "scale(0.98)")}
              onTouchEnd={e => (e.currentTarget.style.transform = "scale(1)")}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: TEXT, fontFamily: FF }}>{c.name || "Unknown"}</div>
                  <div style={{ fontSize: 13, color: MUTED, fontFamily: FF, marginTop: 2 }}>{c.phone}{c.area ? ` · ${c.area}` : ""}</div>
                </div>
                <div style={{ fontSize: 12, color: MUTED, fontFamily: FF, flexShrink: 0, marginTop: 2 }}>
                  {enq.enquiry_date ? new Date(enq.enquiry_date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span style={{ background: sc.bg, color: sc.text, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, fontFamily: FF }}>{enq.status}</span>
                <span style={{ background: oc.bg, color: oc.text, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, fontFamily: FF }}>{enq.order_type}</span>
                {enq.quotation_amount && <span style={{ background: GRAY, color: MUTED, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, fontFamily: FF }}>₹{Number(enq.quotation_amount).toLocaleString()}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState("home");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => setSession(s));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { setLoading(false); return; }
    loadData();
  }, [session]);

  const loadData = async () => {
    setLoading(true);
    const [p, c, e, t] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", session.user.id).single(),
      supabase.from("customers").select("*").order("created_at", { ascending: false }),
      supabase.from("enquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("team_members").select("name").order("name"),
    ]);
    if (p.data) setProfile(p.data);
    if (c.data) setCustomers(c.data);
    if (e.data) setEnquiries(e.data);
    if (t.data) setTeam(t.data.map(x => x.name));
    setLoading(false);
  };

  const signOut = async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); };

  if (session === undefined || loading) return (
    <div style={{ minHeight: "100dvh", background: RED, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
      <div style={{ color: WHITE, fontFamily: FF, fontSize: 28, fontWeight: 800, letterSpacing: 2 }}>BULWARKS</div>
      <div style={{ color: "rgba(255,255,255,0.7)", fontFamily: FF, fontSize: 14 }}>Loading…</div>
    </div>
  );

  if (!session) return <LoginScreen onLogin={loadData} />;

  return (
    <div style={{ fontFamily: FF }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
        body { overscroll-behavior: none; }
        input, select, textarea, button { font-family: 'DM Sans', sans-serif; }
        ::-webkit-scrollbar { display: none; }
      `}</style>

      {screen === "home" && (
        <HomeScreen
          profile={profile}
          onAddEnquiry={() => setScreen("add")}
          onEnquiryList={() => { loadData(); setScreen("list"); }}
          onSignOut={signOut}
        />
      )}
      {screen === "add" && (
        <AddEnquiryScreen
          onBack={() => setScreen("home")}
          onSuccess={() => { loadData(); setScreen("home"); }}
          customers={customers}
          team={team}
        />
      )}
      {screen === "list" && (
        <EnquiryListScreen
          onBack={() => setScreen("home")}
          enquiries={enquiries}
          customers={customers}
        />
      )}
    </div>
  );
}
