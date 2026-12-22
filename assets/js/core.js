// Shared code for every page: data access (Supabase or demo), header state and small helpers.
import { SUPABASE_URL, SUPABASE_ANON_KEY, LAB_WHATSAPP } from "./config.js";

export const CITIES = ["Accra","Kumasi","Takoradi","Cape Coast","Koforidua","Tema","Tamale","Ho","Sunyani","Other"];
export const SERVICES = [["drop","Drop"],["swap","Swap"],["repair","Repair"],["upcycle","Upcycle"],["training","Training"]];
export const CATEGORIES = ["Bags","Clothing","Accessories","Home","Kids","Repairs","Other"];
export const DEMO = !(SUPABASE_URL && SUPABASE_ANON_KEY);
export { LAB_WHATSAPP };

// ---------- helpers ----------
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const ghs = n => "GHS " + Number(n || 0).toLocaleString("en-GB", { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const fmtDate = s => { if (!s) return ""; const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }); };
export const waLink = n => { let d = String(n || "").replace(/\D/g, ""); if (!d) return ""; if (d.startsWith("0")) d = "233" + d.slice(1); return "https://wa.me/" + d; };
export const mapsLink = h => h.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}` : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([h.name, h.landmark, h.area, h.city, "Ghana"].filter(Boolean).join(", "));
export const safeUrl = u => /^https:\/\//i.test(u || "") ? u : "";
export const serviceWords = ts => { const w = (ts || []).map(t => (SERVICES.find(x => x[0] === t) || [t, t])[1].toLowerCase()); if (!w.length) return "Hub"; const s = w.length < 2 ? w[0] : w.slice(0, -1).join(", ") + " and " + w[w.length - 1]; return s[0].toUpperCase() + s.slice(1); };
export const qs = k => new URLSearchParams(location.search).get(k);
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const skeleton = n => Array.from({ length: n }, () => `<div class="sk" aria-hidden="true"><i></i><i></i><i></i></div>`).join("");
export const errText = e => (e && (e.message || e.error_description || e.msg)) || String(e || "Something went wrong");

let tt;
export function toast(t) { let el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.append(el); } el.textContent = t; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 2800); }
export function shake(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
export function fieldErr(el, on) { el.setAttribute("aria-invalid", on ? "true" : "false"); if (on) shake(el); }
export function popCount(el, to) { to = Number(to) || 0; if (reduce || !to) { el.textContent = to.toLocaleString("en-GB"); return; } const t0 = performance.now(); el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); const step = t => { const k = Math.min(1, (t - t0) / 420); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString("en-GB"); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
export async function busy(btn, label, fn) { const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="30 14"><animateTransform attributeName="transform" type="rotate" from="0 9 9" to="360 9 9" dur=".8s" repeatCount="indefinite"/></circle></svg>${esc(label)}`; try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = old; } }
export const checkSvg = `<svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="var(--accent)" stroke-width="4"/><path d="M20 33l8 8 16-18" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const tick = `<span class="box"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
export async function shrinkImage(file, max = 1200, type = "image/webp") { const img = new Image(); const u = URL.createObjectURL(file); img.src = u; await img.decode(); const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return await new Promise(r => c.toBlob(r, type, .82)); }
const blobToDataUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

// ---------- demo backend (browser only) ----------
const DKEY = "ds-demo-v2";
function seed() {
  const hubs = [
    ["h1","Sample hub: Accra","Accra","Adabraka",5.5600,-0.2057,["drop","swap","repair"],"city-accra"],
    ["h2","Sample hub: Kumasi","Kumasi","Adum",6.6930,-1.6240,["drop","swap"],"city-kumasi"],
    ["h3","Sample hub: Takoradi","Takoradi","Market Circle",4.8980,-1.7570,["drop","swap","upcycle"],"city-takoradi"],
    ["h4","Sample hub: Cape Coast","Cape Coast","Kotokuraba",5.1060,-1.2450,["drop","swap","training"],"city-cape-coast"],
    ["h5","Sample hub: Koforidua","Koforidua","Central",6.0910,-0.2590,["drop","repair","upcycle"],"city-koforidua"],
  ].map(([id,name,city,area,lat,lng,services,img]) => ({ id, name, city, area, landmark: "", lat, lng, services, hours: "Saturdays, 9 am to 1 pm", whatsapp: "", accepts: "Clean, dry clothes, shoes and bags. Damaged items go to repair or upcycling.", director_name: null, lead_name: null, status: "live", img: `assets/img/${img}-800.webp` }));
  const users = {
    ama: { id: "ama", full_name: "Ama (sample member)", email: "ama@example.com", phone: "", city: "Accra", role: "member", member_code: "DS-A1B2C3", hub_id: null },
    kofi: { id: "kofi", full_name: "Kofi (sample maker)", email: "kofi@example.com", phone: "", city: "Accra", role: "maker", member_code: "DS-K0F1E2", hub_id: null },
    efua: { id: "efua", full_name: "Efua (sample hub lead)", email: "efua@example.com", phone: "", city: "Accra", role: "hub_lead", member_code: "DS-E7F8A9", hub_id: "h1" },
    admin: { id: "admin", full_name: "Lab admin (sample)", email: "admin@example.com", phone: "", city: "Accra", role: "admin", member_code: "DS-AD0001", hub_id: null },
  };
  const makers = [
    { id: "kofi", business_name: "Sample maker: Denim Remakes", kind: "Upcycler", city: "Accra", area: "Adabraka", hub_id: "h1", bio: "Bags, jackets and caps from old jeans and wax print offcuts.", skills: "Patchwork, bags, alterations", whatsapp: "", momo_number: "", link: "", approved: true },
    { id: "m2", business_name: "Sample maker: Adum Alterations", kind: "Tailor", city: "Kumasi", area: "Adum", hub_id: "h2", bio: "Repairs, hems and zips while you wait.", skills: "Repairs, zips, hems", whatsapp: "", momo_number: "", link: "", approved: true },
  ];
  const img = n => `assets/img/${n}-800.webp`;
  const products = [
    { id: "p1", maker_id: "kofi", title: "Patchwork denim jacket", category: "Clothing", materials: "Two old jackets and wax print offcuts", description: "One of a kind. Denim from two rescued jackets with wax print panels.", price_ghs: 350, quantity: 1, city: "Accra", hub_id: "h1", images: [img("route-upcycle")], status: "live" },
    { id: "p2", maker_id: "kofi", title: "Denim and wax print tote", category: "Bags", materials: "Old jeans, wax print lining", description: "Strong tote with an inside pocket. Holds a laptop.", price_ghs: 120, quantity: 4, city: "Accra", hub_id: "h1", images: [img("sell-maker")], status: "live" },
    { id: "p3", maker_id: "m2", title: "Zip and hem repair", category: "Repairs", materials: "", description: "Bring the garment to the Kumasi sample hub on Saturday.", price_ghs: 25, quantity: 20, city: "Kumasi", hub_id: "h2", images: [img("route-repair")], status: "live" },
    { id: "p4", maker_id: "kofi", title: "Workshop-made shopper bag", category: "Bags", materials: "Rescued cotton and denim", description: "Light shopper bag that folds into its own pocket.", price_ghs: 80, quantity: 6, city: "Accra", hub_id: "h1", images: [img("market-workshop")], status: "live" },
  ];
  const ledger = [
    { id: 1, user_id: "ama", points: 150, reason: "dropped", garments: 30, hub_id: "h1", created_at: "2026-12-05" },
    { id: 2, user_id: "ama", points: 20, reason: "swap", hub_id: "h1", created_at: "2026-12-12" },
    { id: 3, user_id: "ama", points: 90, reason: "dropped", garments: 18, hub_id: "h1", created_at: "2026-12-16" },
    { id: 4, user_id: "kofi", points: 100, reason: "sale", created_at: "2026-12-14" },
  ];
  return {
    me: "ama", users, hubs, makers, products, ledger,
    orders: [{ id: "o1", product_id: "p2", buyer_id: "ama", maker_id: "kofi", quantity: 1, unit_price_ghs: 120, points_used: 0, credit_ghs: 0, pickup: "Sample hub: Accra", note: "Blue lining please", status: "requested", commission_ghs: 0, created_at: "2026-12-18" }],
    rewards: [
      { id: "r1", title: "GHS 5 airtime", kind: "voucher", points_cost: 120, sponsor: "Sponsor to be confirmed", description: "MTN, Telecel or AirtelTigo", stock: 50, active: true },
      { id: "r2", title: "Free seat at a repair workshop", kind: "perk", points_cost: 150, sponsor: "", description: "Learn hems, buttons and zips", stock: null, active: true },
      { id: "r3", title: "Early entry to the next swap", kind: "perk", points_cost: 60, sponsor: "", description: "First 30 minutes before the doors open", stock: null, active: true },
    ],
    redemptions: [], suggestions: [],
    events: [{ id: "e1", title: "Sample swap: school uniforms and children's clothes", event_date: "2027-01-23", time_text: "10 am to 2 pm", city: "Accra", hub_id: "h1", venue: "Sample hub: Accra", details: "Bring up to 10 clean items.", contact: "" }],
    impact: [
      { kind: "dropped", count: 48, city: "Accra", log_date: "2026-12-16" }, { kind: "swapped", count: 31, city: "Accra", log_date: "2026-12-12" },
      { kind: "dropped", count: 22, city: "Kumasi", log_date: "2026-12-12" }, { kind: "repaired", count: 9, city: "Kumasi", log_date: "2026-12-12" },
      { kind: "remade", count: 6, city: "Accra", log_date: "2026-12-14" }, { kind: "people", count: 64, city: "Accra", log_date: "2026-12-12" },
    ],
    settings: { points_per_garment_dropped: 5, points_per_swap_attended: 20, points_per_repair_job: 25, points_per_sale_maker: 50, points_per_purchase_buyer: 10, ghs_per_point: 0.05, min_points_credit: 100, max_credit_share: 0.5, commission_rate: 0.10, cash_redemption_enabled: false, min_points_cash: 1000, monthly_cash_cap_points: 2000 },
  };
}
let D;
function dload() { try { D = JSON.parse(localStorage.getItem(DKEY)); } catch { D = null; } if (!D) { D = seed(); dsave(); } }
function dsave() { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch {} }
const did = () => Math.random().toString(36).slice(2, 10);
const fail = m => { throw new Error(m); };
const dme = () => D.me ? D.users[D.me] : null;
const dbal = u => D.ledger.filter(l => l.user_id === u).reduce((a, l) => a + l.points, 0);
const S = k => D.settings[k];
const hubImg = h => h.img || null;

const demoApi = {
  async session() { return dme(); },
  async signUp({ full_name, email, phone, city, maker }) { const id = did(); D.users[id] = { id, full_name, email, phone, city, role: "member", member_code: "DS-" + did().slice(0, 6).toUpperCase(), hub_id: null }; D.me = id; dsave(); return { needsConfirm: false }; },
  async signIn(email) { const u = Object.values(D.users).find(x => x.email === email.trim().toLowerCase()); if (!u) fail("No sample account with that email. In demo mode, use the role switcher at the top."); D.me = u.id; dsave(); },
  async signOut() { D.me = null; dsave(); },
  async resetPassword() { return true; },
  async me() { const u = dme(); if (!u) return null; return { ...u, balance: dbal(u.id), earned: D.ledger.filter(l => l.user_id === u.id && l.points > 0).reduce((a, l) => a + l.points, 0) }; },
  async updateMe(f) { Object.assign(D.users[D.me], f); dsave(); },
  async settings() { return { ...D.settings }; },
  async saveSetting(k, v) { D.settings[k] = v; dsave(); },
  async hubs(all = false) { return D.hubs.filter(h => all || h.status === "live").map(h => ({ ...h, image: hubImg(h) })); },
  async saveHub(h) { if (h.id) Object.assign(D.hubs.find(x => x.id === h.id), h); else D.hubs.push({ ...h, id: did() }); dsave(); },
  async makers() { return D.makers.filter(m => m.approved); },
  async allMakers() { return D.makers; },
  async myMaker() { return D.makers.find(m => m.id === D.me) || null; },
  async saveMaker(m) { const ex = D.makers.find(x => x.id === D.me); if (ex) Object.assign(ex, m); else D.makers.push({ ...m, id: D.me, approved: false }); if (D.users[D.me].role === "member") D.users[D.me].role = "maker"; dsave(); },
  async approveMaker(id, ok) { D.makers.find(m => m.id === id).approved = ok; dsave(); },
  async products(f = {}) { return D.products.filter(p => ["live", "sold_out"].includes(p.status) && D.makers.find(m => m.id === p.maker_id && m.approved)).map(p => ({ ...p, maker: D.makers.find(m => m.id === p.maker_id) })); },
  async product(id) { const p = D.products.find(x => x.id === id); return p ? { ...p, maker: D.makers.find(m => m.id === p.maker_id), hub: D.hubs.find(h => h.id === p.hub_id) } : null; },
  async myProducts() { return D.products.filter(p => p.maker_id === D.me); },
  async saveProduct(p, files) { const imgs = []; for (const f of files || []) imgs.push(await blobToDataUrl(await shrinkImage(f, 700, "image/jpeg"))); if (p.status === "live" && !D.makers.find(m => m.id === D.me && m.approved)) fail("Your maker profile must be approved before products go live"); if (p.id) { const ex = D.products.find(x => x.id === p.id && x.maker_id === D.me); Object.assign(ex, p); if (imgs.length) ex.images = imgs; } else D.products.push({ ...p, id: did(), maker_id: D.me, images: imgs }); dsave(); },
  async deleteProduct(id) { D.products = D.products.filter(p => !(p.id === id && p.maker_id === D.me)); dsave(); },
  async placeOrder({ product_id, quantity, points, pickup, note }) {
    const u = dme(); if (!u) fail("Kindly sign in first"); const p = D.products.find(x => x.id === product_id && x.status === "live"); if (!p) fail("This product is not available");
    if (p.maker_id === u.id) fail("You cannot order your own product"); if (quantity < 1 || quantity > p.quantity) fail(`Only ${p.quantity} left`);
    const total = p.price_ghs * quantity; let credit = 0; points = points || 0;
    if (points) { if (points < S("min_points_credit")) fail(`Use at least ${S("min_points_credit")} points`); if (points > dbal(u.id)) fail(`You have ${dbal(u.id)} points`); credit = Math.round(points * S("ghs_per_point") * 100) / 100; if (credit > total * S("max_credit_share")) fail("Points can pay at most half of this order"); }
    const id = did(); D.orders.push({ id, product_id, buyer_id: u.id, maker_id: p.maker_id, quantity, unit_price_ghs: p.price_ghs, points_used: points, credit_ghs: credit, pickup, note, status: "requested", commission_ghs: 0, created_at: today() });
    if (points) D.ledger.push({ id: did(), user_id: u.id, points: -points, reason: "order_credit", order_id: id, created_at: today() }); dsave(); return id;
  },
  async myOrders() { const enrich = o => ({ ...o, product: D.products.find(p => p.id === o.product_id), maker: D.makers.find(m => m.id === o.maker_id), buyer: D.users[o.buyer_id] }); return { bought: D.orders.filter(o => o.buyer_id === D.me).map(enrich), sold: D.orders.filter(o => o.maker_id === D.me).map(enrich) }; },
  async updateOrder(id, status) {
    const o = D.orders.find(x => x.id === id); const me = D.me;
    if (status === "cancelled" && !(o.buyer_id === me && o.status === "requested")) fail("Only the buyer can cancel a request that is not yet accepted");
    if (["accepted", "declined"].includes(status) && !(o.maker_id === me && o.status === "requested")) fail("Only the maker can accept or decline a new request");
    if (status === "completed" && !(o.maker_id === me && o.status === "accepted")) fail("Only the maker can complete an accepted order");
    if (["cancelled", "declined"].includes(status) && o.points_used) D.ledger.push({ id: did(), user_id: o.buyer_id, points: o.points_used, reason: "order_refund", created_at: today() });
    if (status === "accepted") { const p = D.products.find(x => x.id === o.product_id); if (p.quantity < o.quantity) fail("Not enough stock left"); p.quantity -= o.quantity; if (!p.quantity) p.status = "sold_out"; }
    if (status === "completed") { o.commission_ghs = Math.round(o.unit_price_ghs * o.quantity * S("commission_rate") * 100) / 100; D.ledger.push({ id: did(), user_id: o.maker_id, points: S("points_per_sale_maker"), reason: "sale", created_at: today() }, { id: did(), user_id: o.buyer_id, points: S("points_per_purchase_buyer"), reason: "purchase", created_at: today() }); D.impact.push({ kind: "remade", count: o.quantity, city: "Accra", log_date: today() }); }
    o.status = status; dsave();
  },
  async ledger() { return D.ledger.filter(l => l.user_id === D.me).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))); },
  async awardPoints(code, reason, garments) {
    const me = dme(); if (!me || !["admin", "hub_lead"].includes(me.role)) fail("Only hub leads and admins can confirm points");
    const u = Object.values(D.users).find(x => x.member_code === code.trim().toUpperCase()); if (!u) fail("No member with that code"); if (u.id === me.id) fail("You cannot award points to yourself");
    const pts = reason === "dropped" ? garments * S("points_per_garment_dropped") : reason === "swap" ? S("points_per_swap_attended") : (garments || 1) * S("points_per_repair_job");
    if (reason === "dropped" && !(garments >= 1 && garments <= 200)) fail("Garments must be between 1 and 200");
    D.ledger.push({ id: did(), user_id: u.id, points: pts, reason, garments, hub_id: me.hub_id, created_at: today() });
    if (reason !== "swap") D.impact.push({ kind: reason === "dropped" ? "dropped" : "repaired", count: garments || 1, city: me.city || "Accra", log_date: today() }); dsave(); return { points: pts, name: u.full_name };
  },
  async rewards() { return D.rewards.filter(r => r.active); },
  async saveReward(r) { if (r.id) Object.assign(D.rewards.find(x => x.id === r.id), r); else D.rewards.push({ ...r, id: did(), active: true }); dsave(); },
  async redeem({ reward_id, kind, points, details }) {
    const u = dme(); if (!u) fail("Kindly sign in first"); const bal = dbal(u.id); let cost, rew = null;
    if (kind === "cash") { if (!S("cash_redemption_enabled")) fail("Cash redemption is not open yet"); cost = points; if (cost < S("min_points_cash")) fail(`Cash out at least ${S("min_points_cash")} points`); if (!details) fail("Add your MoMo number"); }
    else { rew = D.rewards.find(r => r.id === reward_id && r.active); if (!rew) fail("This reward is not available"); if (rew.stock != null && rew.stock < 1) fail("This reward is out of stock"); cost = rew.points_cost; }
    if (cost > bal) fail(`You have ${bal} points`); if (rew && rew.stock != null) rew.stock--;
    const id = did(); D.redemptions.push({ id, user_id: u.id, reward_id: rew?.id || null, kind, points: cost, details, status: "requested", created_at: today(), title: rew?.title || "Cash via MoMo" });
    D.ledger.push({ id: did(), user_id: u.id, points: -cost, reason: "redeemed", created_at: today() }); dsave();
  },
  async myRedemptions() { return D.redemptions.filter(r => r.user_id === D.me); },
  async allRedemptions() { return D.redemptions.map(r => ({ ...r, user: D.users[r.user_id] })); },
  async handleRedemption(id, status) { const d = D.redemptions.find(r => r.id === id); if (d.status !== "requested") fail("Already handled"); if (status === "rejected") { D.ledger.push({ id: did(), user_id: d.user_id, points: d.points, reason: "redemption_refund", created_at: today() }); const r = D.rewards.find(x => x.id === d.reward_id); if (r && r.stock != null) r.stock++; } d.status = status; dsave(); },
  async events() { return D.events; },
  async saveEvent(e) { D.events.push({ ...e, id: did() }); dsave(); },
  async deleteEvent(id) { D.events = D.events.filter(e => e.id !== id); dsave(); },
  async impact() { return D.impact; },
  async logImpact(l) { D.impact.push({ ...l, log_date: l.log_date || today() }); dsave(); },
  async suggestHub(s) { if (!dme()) fail("Kindly sign in first"); D.suggestions.push({ ...s, id: did(), user_id: D.me, status: "new", created_at: today(), submitter: dme().full_name }); dsave(); },
  async suggestions() { return D.suggestions.filter(s => s.status === "new"); },
  async approveSuggestion(id, lat, lng, director, lead) { const s = D.suggestions.find(x => x.id === id); D.hubs.push({ id: did(), name: s.name, city: s.city, area: s.area, landmark: s.landmark, lat, lng, services: s.services, hours: s.hours, whatsapp: s.whatsapp, accepts: s.accepts, director_name: director || null, lead_name: lead || null, status: "live" }); s.status = "approved"; dsave(); },
  async rejectSuggestion(id) { D.suggestions.find(x => x.id === id).status = "rejected"; dsave(); },
  async settlements() { const by = {}; D.orders.filter(o => o.status === "completed").forEach(o => { const s = by[o.maker_id] ||= { maker_id: o.maker_id, sales: 0, gross_ghs: 0, commission_ghs: 0, credit_owed_ghs: 0 }; s.sales++; s.gross_ghs += o.unit_price_ghs * o.quantity; s.commission_ghs += o.commission_ghs; s.credit_owed_ghs += o.credit_ghs; }); return Object.values(by).map(s => ({ ...s, net_due_ghs: s.commission_ghs - s.credit_owed_ghs, maker: D.makers.find(m => m.id === s.maker_id) })); },
  async setRole(id, role, hub_id) { Object.assign(D.users[id], { role, hub_id: hub_id || null }); dsave(); },
  async findMember(code) { const u = Object.values(D.users).find(x => x.member_code === code.trim().toUpperCase()); return u ? { id: u.id, full_name: u.full_name, role: u.role } : null; },
  async ai() { fail("The AI helpers switch on after launch, once the Lab adds its AI key."); },
  // demo only
  demoUsers: () => Object.values(D.users).slice(0, 4), demoSwitch(id) { D.me = id || null; dsave(); }, demoReset() { localStorage.removeItem(DKEY); dload(); },
};

// ---------- Supabase backend ----------
let sb = null;
async function client() { if (sb) return sb; const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm"); sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }); return sb; }
const ok = ({ data, error }) => { if (error) throw error; return data; };
// Uploaded photos live in Supabase Storage; sample data may point at the site's own illustrations (assets/...).
const pub = path => /^(https:\/\/|assets\/)/.test(path) ? path : `${SUPABASE_URL}/storage/v1/object/public/products/${path}`;
const withImages = p => ({ ...p, images: (p.image_paths || []).map(pub) });
let cachedUser;
const liveApi = {
  async session() { const c = await client(); const { data } = await c.auth.getSession(); cachedUser = data.session?.user || null; return cachedUser; },
  async signUp({ full_name, email, phone, city, password }) { const c = await client(); const r = ok(await c.auth.signUp({ email, password, options: { data: { full_name, phone, city }, emailRedirectTo: location.origin + "/account" } })); return { needsConfirm: !r.session }; },
  async signIn(email, password) { const c = await client(); ok(await c.auth.signInWithPassword({ email, password })); },
  async signOut() { const c = await client(); await c.auth.signOut(); },
  async resetPassword(email) { const c = await client(); ok(await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/account" })); },
  async me() { const u = await this.session(); if (!u) return null; const c = await client(); const p = ok(await c.from("profiles").select("*").eq("id", u.id).maybeSingle()); const b = ok(await c.from("my_points").select("balance,earned").eq("user_id", u.id).maybeSingle()); return p ? { ...p, email: u.email, balance: b?.balance || 0, earned: b?.earned || 0 } : null; },
  async updateMe(f) { const c = await client(); ok(await c.from("profiles").update(f).eq("id", cachedUser.id)); },
  async settings() { const c = await client(); const rows = ok(await c.from("settings").select("key,value")); return Object.fromEntries(rows.map(r => [r.key, r.value])); },
  async saveSetting(k, v) { const c = await client(); ok(await c.from("settings").update({ value: v }).eq("key", k)); },
  async hubs(all = false) { const c = await client(); let q = c.from("hubs").select("*").order("city"); if (!all) q = q.eq("status", "live"); return ok(await q).map(h => ({ ...h, image: /^(https:\/\/|assets\/)/.test(h.image_url || "") ? h.image_url : null })); },
  async saveHub(h) { const c = await client(); ok(h.id ? await c.from("hubs").update(h).eq("id", h.id) : await c.from("hubs").insert(h)); },
  async makers() { const c = await client(); return ok(await c.from("makers").select("*").eq("approved", true).order("business_name")); },
  async allMakers() { const c = await client(); return ok(await c.from("makers").select("*").order("created_at", { ascending: false })); },
  async myMaker() { const u = await this.session(); if (!u) return null; const c = await client(); return ok(await c.from("makers").select("*").eq("id", u.id).maybeSingle()); },
  async saveMaker(m) { const c = await client(); ok(await c.from("makers").upsert({ ...m, id: cachedUser.id })); },
  async approveMaker(id, okv) { const c = await client(); ok(await c.from("makers").update({ approved: okv }).eq("id", id)); if (okv) ok(await c.from("profiles").update({ role: "maker" }).eq("id", id).eq("role", "member")); },
  async products() { const c = await client(); return ok(await c.from("products").select("*, maker:makers(business_name,city,whatsapp,kind)").in("status", ["live", "sold_out"]).order("created_at", { ascending: false })).map(withImages); },
  async product(id) { const c = await client(); const p = ok(await c.from("products").select("*, maker:makers(*), hub:hubs(name,city,area)").eq("id", id).maybeSingle()); return p && withImages(p); },
  async myProducts() { const u = await this.session(); const c = await client(); return ok(await c.from("products").select("*").eq("maker_id", u.id).order("created_at", { ascending: false })).map(withImages); },
  async saveProduct(p, files) { const c = await client(); const paths = []; for (const f of files || []) { const b = await shrinkImage(f); const path = `${cachedUser.id}/${crypto.randomUUID()}.webp`; ok(await c.storage.from("products").upload(path, b, { contentType: "image/webp" })); paths.push(path); } const row = { ...p }; delete row.images; if (paths.length) row.image_paths = paths; ok(p.id ? await c.from("products").update(row).eq("id", p.id) : await c.from("products").insert({ ...row, maker_id: cachedUser.id })); },
  async deleteProduct(id) { const c = await client(); ok(await c.from("products").delete().eq("id", id)); },
  async placeOrder({ product_id, quantity, points, pickup, note }) { const c = await client(); return ok(await c.rpc("place_order", { p_product: product_id, p_quantity: quantity, p_points: points || 0, p_pickup: pickup, p_note: note })); },
  async myOrders() { const u = await this.session(); const c = await client(); const sel = "*, product:products(title,image_paths), maker:makers(business_name,whatsapp,momo_number), buyer:profiles!orders_buyer_id_fkey(full_name,phone)"; const all = ok(await c.from("orders").select(sel).order("created_at", { ascending: false })).map(o => ({ ...o, product: o.product && withImages(o.product) })); return { bought: all.filter(o => o.buyer_id === u.id), sold: all.filter(o => o.maker_id === u.id) }; },
  async updateOrder(id, status) { const c = await client(); ok(await c.rpc("update_order", { p_order: id, p_status: status })); },
  async ledger() { const c = await client(); return ok(await c.from("points_ledger").select("*").eq("user_id", cachedUser.id).order("created_at", { ascending: false }).limit(100)); },
  async awardPoints(code, reason, garments) { const c = await client(); const pts = ok(await c.rpc("award_points", { p_member_code: code, p_reason: reason, p_garments: garments || null, p_hub: null })); return { points: pts }; },
  async rewards() { const c = await client(); return ok(await c.from("rewards").select("*").eq("active", true).order("points_cost")); },
  async saveReward(r) { const c = await client(); ok(r.id ? await c.from("rewards").update(r).eq("id", r.id) : await c.from("rewards").insert(r)); },
  async redeem({ reward_id, kind, points, details }) { const c = await client(); ok(await c.rpc("request_redemption", { p_reward: reward_id || null, p_kind: kind, p_points: points || 0, p_details: details || "" })); },
  async myRedemptions() { const c = await client(); return ok(await c.from("redemptions").select("*, reward:rewards(title)").eq("user_id", cachedUser.id).order("created_at", { ascending: false })).map(r => ({ ...r, title: r.reward?.title || "Cash via MoMo" })); },
  async allRedemptions() { const c = await client(); return ok(await c.from("redemptions").select("*, reward:rewards(title), user:profiles!redemptions_user_id_fkey(full_name,phone,member_code)").order("created_at", { ascending: false })).map(r => ({ ...r, title: r.reward?.title || "Cash via MoMo" })); },
  async handleRedemption(id, status) { const c = await client(); ok(await c.rpc("handle_redemption", { p_id: id, p_status: status })); },
  async events() { const c = await client(); return ok(await c.from("events").select("*").order("event_date")); },
  async saveEvent(e) { const c = await client(); ok(await c.from("events").insert(e)); },
  async deleteEvent(id) { const c = await client(); ok(await c.from("events").delete().eq("id", id)); },
  async impact() { const c = await client(); return ok(await c.from("impact_logs").select("kind,count,city,log_date").limit(5000)); },
  async logImpact(l) { const c = await client(); ok(await c.from("impact_logs").insert(l)); },
  async suggestHub(s) { const c = await client(); if (!cachedUser) await this.session(); if (!cachedUser) fail("Kindly sign in first"); ok(await c.from("hub_suggestions").insert({ ...s, user_id: cachedUser.id })); },
  async suggestions() { const c = await client(); return ok(await c.from("hub_suggestions").select("*").eq("status", "new").order("created_at")); },
  async approveSuggestion(id, lat, lng, director, lead) { const c = await client(); ok(await c.rpc("approve_suggestion", { p_id: id, p_lat: lat, p_lng: lng, p_director: director || "", p_lead: lead || "" })); },
  async rejectSuggestion(id) { const c = await client(); ok(await c.from("hub_suggestions").update({ status: "rejected" }).eq("id", id)); },
  async settlements() { const c = await client(); const rows = ok(await c.from("maker_settlements").select("*")); const makers = ok(await c.from("makers").select("id,business_name")); return rows.map(r => ({ ...r, maker: makers.find(m => m.id === r.maker_id) })); },
  async setRole(id, role, hub_id) { const c = await client(); ok(await c.from("profiles").update({ role, hub_id: hub_id || null }).eq("id", id)); },
  async findMember(code) { const c = await client(); return ok(await c.from("profiles").select("id,full_name,role").eq("member_code", code.trim().toUpperCase()).maybeSingle()); },
  async ai(task, payload) { const c = await client(); const { data } = await c.auth.getSession(); const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (data.session?.access_token || "") }, body: JSON.stringify({ task, ...payload }) }); const j = await r.json().catch(() => ({})); if (!r.ok) fail(j.error || "The helper could not answer just now"); return j; },
};

if (DEMO) dload();
export const api = DEMO ? demoApi : liveApi;

// ---------- page chrome ----------
export async function initPage({ needAuth = false, roles = null } = {}) {
  const mb = $("#menuBtn"), nav = $("#nav");
  if (mb) { mb.onclick = () => { const o = mb.getAttribute("aria-expanded") !== "true"; mb.setAttribute("aria-expanded", o); nav.classList.toggle("open", o); }; document.addEventListener("click", e => { if (!e.target.closest("#nav,#menuBtn")) { mb.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); } }); addEventListener("keydown", e => { if (e.key === "Escape") { mb.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); } }); }
  const here = location.pathname.split("/").pop().replace(".html", "") || "index";
  $$("#nav a[data-p]").forEach(a => { if (a.dataset.p === here) a.setAttribute("aria-current", "page"); });
  if (DEMO) demoBar();
  let me = null; try { me = await api.me(); } catch (e) { console.warn(e); }
  const acct = $("#hAcct"), pts = $("#hPts");
  if (me) { acct.textContent = "My account"; acct.href = "account.html"; pts.classList.remove("hidden"); pts.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 9.5l2 2 4-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="num">${me.balance.toLocaleString("en-GB")}</span><span class="sr"> points</span>`; if (["admin", "hub_lead", "director"].includes(me.role)) $("#hAdmin")?.classList.remove("hidden"); }
  if (needAuth && !me) { location.href = "join.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); return null; }
  if (roles && (!me || !roles.includes(me.role))) { $("main").innerHTML = `<div class="wrap page"><h1>This page is for Lab staff</h1><p class="muted">Sign in with a hub lead or admin account to use it.</p><a class="btn" href="index.html">Go to the home page</a></div>`; return null; }
  return me;
}
function demoBar() {
  if ($(".demo")) return;
  const b = document.createElement("div"); b.className = "demo";
  b.innerHTML = `<div class="wrap"><span><b>Demo mode.</b> Sample data, saved only in this browser.</span><label class="sr" for="demoWho">View as</label><select id="demoWho"><option value="">Signed out</option>${demoApi.demoUsers().map(u => `<option value="${u.id}">${esc(u.full_name)}</option>`).join("")}</select><button class="btn sm quiet" type="button" id="demoReset" style="color:var(--ink);min-height:36px">Reset sample data</button></div>`;
  document.body.prepend(b); $("#demoWho").value = D.me || ""; $("#demoWho").onchange = e => { demoApi.demoSwitch(e.target.value); location.reload(); }; $("#demoReset").onclick = () => { demoApi.demoReset(); location.reload(); };
}
export function cityChips(el, cur, on, all = "All cities") { const list = [["All", all], ...CITIES.map(c => [c, c])]; el.innerHTML = list.map(([v, l]) => `<button class="chip" type="button" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(l)}</button>`).join(""); el.onclick = e => { const b = e.target.closest("button"); if (!b) return; $$("button", el).forEach(x => x.setAttribute("aria-pressed", x === b)); on(b.dataset.v); }; }
export function chipRow(el, list, cur, on) { el.innerHTML = list.map(([v, l]) => `<button class="chip" type="button" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(l)}</button>`).join(""); el.onclick = e => { const b = e.target.closest("button"); if (!b) return; $$("button", el).forEach(x => x.setAttribute("aria-pressed", x === b)); on(b.dataset.v); }; }
export const options = (list, sel) => list.map(v => Array.isArray(v) ? `<option value="${esc(v[0])}"${v[0] === sel ? " selected" : ""}>${esc(v[1])}</option>` : `<option${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
export function productCard(p, i = 0) { const img = p.images?.[0]; return `<a class="prod fade" style="animation-delay:${Math.min(i, 8) * 40}ms" href="product.html?id=${encodeURIComponent(p.id)}"><div class="ph">${img ? `<img src="${esc(img)}" alt="" loading="lazy" width="800" height="600">` : ""}</div><div class="bd"><span class="tag">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p class="muted small" style="margin:0 0 8px">${esc(p.maker?.business_name || "")}, ${esc(p.city)}</p><div class="price num">${p.status === "sold_out" ? "Sold out" : ghs(p.price_ghs)}</div></div></a>`; }

export function memberCard(el, me, rate) {
  el.innerHTML = `<div class="mcard"><div><p>Your points</p><div class="bal num">${me.balance.toLocaleString("en-GB")}</div><p class="num">Worth about ${ghs(me.balance * rate)} as marketplace credit</p><p style="margin-top:14px">Member code</p><div class="code">${esc(me.member_code)}</div><p class="small">Show this code or the QR at a hub so the lead can add your points.</p></div><div class="qr" aria-label="QR code of your member code"></div></div>`;
  const box = el.querySelector(".qr");
  const draw = (n = 0) => { if (!window.qrcode) return n < 40 && setTimeout(() => draw(n + 1), 200); const q = qrcode(0, "M"); q.addData(me.member_code); q.make(); box.innerHTML = q.createImgTag(4, 0); box.querySelector("img").alt = "QR code for " + me.member_code; };
  draw();
}

// ---------- empty states ----------
// Small line drawings in the brand colour; the stitched gold line is the site's one creative highlight.
const STITCH = `stroke="#ffbf37" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round" fill="none"`;
const ART = {
  rail: `<path d="M18 22h96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M24 22v74M108 22v74M14 96h20M98 96h20" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><g class="swing"><path d="M66 22v8a6 6 0 1 1-6 6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M66 36l-22 14h44z" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/><path d="M50 50h32l-4 32H54z" fill="currentColor" opacity=".14"/><path d="M52 64h28" ${STITCH}/></g>`,
  pin: `<path d="M14 30l32-10 40 10 32-10v62l-32 10-40-10-32 10z" stroke="currentColor" stroke-width="3" fill="currentColor" fill-opacity=".08" stroke-linejoin="round"/><path d="M46 20v62M86 30v62" stroke="currentColor" stroke-width="2" opacity=".5"/><path d="M24 70c14-12 30 6 46-6s26-4 36-14" ${STITCH}/><path d="M66 12c-11 0-18 8-18 17 0 13 18 29 18 29s18-16 18-29c0-9-7-17-18-17z" fill="currentColor"/><circle cx="66" cy="29" r="6" fill="var(--surface)"/>`,
  calendar: `<rect x="24" y="22" width="84" height="72" rx="12" stroke="currentColor" stroke-width="3.5" fill="currentColor" fill-opacity=".08"/><path d="M24 42h84" stroke="currentColor" stroke-width="3.5"/><path d="M44 14v16M88 14v16" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M50 60l-8 8 8 8M82 60l8 8-8 8M44 68h44" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 86h68" ${STITCH}/>`,
  bag: `<path d="M30 40h72l-6 56H36z" stroke="currentColor" stroke-width="3.5" fill="currentColor" fill-opacity=".08" stroke-linejoin="round"/><path d="M50 40v-6a16 16 0 0 1 32 0v6" stroke="currentColor" stroke-width="3.5" fill="none"/><path d="M34 60h64" ${STITCH}/>`,
  gift: `<rect x="26" y="44" width="80" height="50" rx="8" stroke="currentColor" stroke-width="3.5" fill="currentColor" fill-opacity=".08"/><rect x="20" y="32" width="92" height="16" rx="6" stroke="currentColor" stroke-width="3.5" fill="none"/><path d="M66 32v62" ${STITCH}/><path d="M66 32c-6-14-24-16-24-6s18 6 24 6zM66 32c6-14 24-16 24-6s-18 6-24 6z" stroke="currentColor" stroke-width="3" fill="none"/>`,
  search: `<circle cx="56" cy="48" r="26" stroke="currentColor" stroke-width="4" fill="currentColor" fill-opacity=".08"/><path d="M75 67l22 22" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M42 48h28" ${STITCH}/>`,
};
export function emptyState({ art = "rail", title, text = "", actions = [], small = false }) {
  const acts = actions.map(a => a.href ? `<a class="btn${a.quiet ? " quiet" : ""}${small ? " sm" : ""}" href="${esc(a.href)}">${esc(a.label)}</a>` : `<button class="btn${a.quiet ? " quiet" : ""}${small ? " sm" : ""}" type="button" data-empty-act="${esc(a.id)}">${esc(a.label)}</button>`).join("");
  return `<div class="empty fade${small ? " sm" : ""}"><svg class="art" viewBox="0 0 132 104" aria-hidden="true">${ART[art] || ART.rail}</svg><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ""}${acts ? `<div class="acts">${acts}</div>` : ""}</div>`;
}
