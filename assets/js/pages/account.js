import { api, initPage, $, $$, esc, ghs, fmtDate, toast, busy, errText, memberCard, CITIES, options, waLink, emptyState } from "../core.js";
const me = await initPage({ needAuth: true });
if (me) {
  const settings = await api.settings();
  $("#hi").textContent = "Hello, " + (me.full_name.split(" ")[0] || "there");
  memberCard($("#card"), me, Number(settings.ghs_per_point));
  $("#out").onclick = async () => { await api.signOut(); location.href = "index.html"; };
  $("#pName").value = me.full_name || ""; $("#pPhone").value = me.phone || ""; $("#pCity").innerHTML = options(CITIES, me.city || "Accra"); $("#pMomo").value = me.momo_number || "";
  $("#pf").onsubmit = async e => { e.preventDefault(); try { await busy($("#pBtn"), "Saving…", () => api.updateMe({ full_name: $("#pName").value.trim(), phone: $("#pPhone").value.trim(), city: $("#pCity").value, momo_number: $("#pMomo").value.trim() })); toast("Profile saved"); } catch (err) { toast(errText(err)); } };

  const STATE = { requested: ["Waiting for the maker", ""], accepted: ["Accepted: arrange pickup and payment", "ok"], declined: ["Declined", "no"], completed: ["Completed", "ok"], cancelled: ["Cancelled", "no"] };
  const img = o => o.product?.images?.[0] || null;
  const row = (o, side) => {
    const s = STATE[o.status] || [o.status, ""]; const pay = o.unit_price_ghs * o.quantity - o.credit_ghs;
    const who = side === "bought" ? (o.maker?.business_name || "Maker") : (o.buyer?.full_name || "Buyer");
    const wa = side === "bought" ? waLink(o.maker?.whatsapp) : waLink(o.buyer?.phone);
    const acts = side === "bought"
      ? (o.status === "requested" ? `<button class="btn sm quiet" data-o="${esc(o.id)}" data-s="cancelled">Cancel</button>` : "")
      : (o.status === "requested" ? `<button class="btn sm" data-o="${esc(o.id)}" data-s="accepted">Accept</button><button class="btn sm quiet" data-o="${esc(o.id)}" data-s="declined">Decline</button>` : o.status === "accepted" ? `<button class="btn sm" data-o="${esc(o.id)}" data-s="completed">Mark completed</button>` : "");
    return `<div class="ord fade">${img(o) ? `<img src="${esc(img(o))}" alt="">` : `<img alt="">`}<div><h3>${esc(o.product?.title || "Product")} × ${o.quantity}</h3><p class="muted">${esc(who)} · ${esc(fmtDate(o.created_at))} · ${esc(o.pickup || "")}</p><p><span class="state ${s[1]}">${esc(s[0])}</span> <span class="num">${ghs(pay)} to pay${o.credit_ghs ? `, ${ghs(o.credit_ghs)} paid with points` : ""}</span></p>${o.note ? `<p class="small muted">Note: ${esc(o.note)}</p>` : ""}</div><div class="acts">${wa ? `<a class="btn sm quiet" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${acts}</div></div>`;
  };
  const load = async () => {
    const { bought, sold } = await api.myOrders();
    $("#bought").innerHTML = bought.length ? bought.map(o => row(o, "bought")).join("") : emptyState({ art: "bag", title: "No orders yet", text: "Products remade from rescued clothes, from makers near you.", actions: [{ href: "market.html", label: "Visit the marketplace" }], small: true });
    const maker = await api.myMaker();
    $("#salesSec").classList.toggle("hidden", !maker); $("#salesLink").classList.toggle("hidden", !maker);
    $("#sold").innerHTML = sold.length ? sold.map(o => row(o, "sold")).join("") : emptyState({ art: "rail", title: "No orders for you yet", text: "Share your product links on WhatsApp to bring in your first buyers.", actions: [{ href: "sell.html", label: "Manage my listings", quiet: true }], small: true });
    $$("[data-o]").forEach(b => b.onclick = async () => { const label = { accepted: "Accepting…", declined: "Declining…", completed: "Completing…", cancelled: "Cancelling…" }[b.dataset.s]; try { await busy(b, label, () => api.updateOrder(b.dataset.o, b.dataset.s)); toast(b.dataset.s === "completed" ? "Completed. Points added for you and the buyer." : "Updated"); load(); } catch (err) { toast(errText(err)); } });
  };
  load();
  const reds = await api.myRedemptions();
  $("#reds").innerHTML = reds.length ? reds.map(r => `<div class="ord" style="grid-template-columns:1fr auto"><div><h3>${esc(r.title)}</h3><p class="muted num">${r.points} points · ${esc(fmtDate(r.created_at))}</p></div><span class="state ${r.status === "fulfilled" ? "ok" : r.status === "rejected" ? "no" : ""}">${r.status === "requested" ? "Being processed" : r.status === "fulfilled" ? "Sent" : "Refunded"}</span></div>`).join("") : emptyState({ art: "gift", title: "No rewards yet", text: "Spend your points on credit, vouchers and workshop seats.", actions: [{ href: "rewards.html", label: "See rewards" }], small: true });
}
