import { api, initPage, $, $$, esc, SERVICES, cityChips, chipRow, serviceWords, mapsLink, waLink, skeleton, qs, DEMO, emptyState } from "../core.js";
import { GHANA, project } from "../ghana-map.js";
await initPage();
const st = { city: qs("city") || "All", svc: "all", sel: null };
cityChips($("#cityChips"), st.city, v => { st.city = v; render(); });
chipRow($("#svcChips"), [["all", "Any service"], ...SERVICES], "all", v => { st.svc = v; render(); });
$("#list").innerHTML = skeleton(3);
const hubs = await api.hubs();
const CITYPTS = [["Accra", 5.6037, -0.187], ["Kumasi", 6.6885, -1.6244], ["Takoradi", 4.896, -1.7554], ["Cape Coast", 5.1053, -1.2466], ["Koforidua", 6.094, -0.2591], ["Tamale", 9.4008, -0.8393], ["Ho", 6.6008, 0.4713], ["Sunyani", 7.3349, -2.3123]];
const filtered = () => hubs.filter(h => (st.city === "All" || h.city === st.city) && (st.svc === "all" || (h.services || []).includes(st.svc)));
function drawMap(list) {
  const pins = list.filter(h => h.lat != null).map(h => { const [x, y] = project(h.lat, h.lng); return `<g class="pin${st.sel === h.id ? " on" : ""}" data-id="${esc(h.id)}" tabindex="0" role="button" aria-label="${esc(h.name)}, ${esc(h.city)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11"/></g>`; }).join("");
  const labels = CITYPTS.map(([n, la, lo]) => { const [x, y] = project(la, lo); return `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--muted)"/><text x="${x + 9}" y="${y - 8}">${n}</text>`; }).join("");
  $("#map").innerHTML = `<svg viewBox="-10 -10 ${GHANA.w + 20} ${GHANA.h + 20}" role="img" aria-label="Map of Ghana showing ${list.length} hubs"><path class="land" d="${GHANA.d}"/>${labels}${pins}</svg><p class="small muted" style="margin:8px 4px 0">Map outline: Natural Earth. Pins are approximate${DEMO ? "; sample hubs shown in demo mode" : ""}.</p>`;
  $$("#map .pin").forEach(g => { const go = () => select(g.dataset.id, true); g.onclick = go; g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }; });
}
function card(h) {
  const wa = waLink(h.whatsapp);
  return `<article class="hub fade${h.image ? "" : " noimg"}${st.sel === h.id ? " on" : ""}" id="hub-${esc(h.id)}" data-id="${esc(h.id)}"><div class="ph">${h.image ? `<img src="${esc(h.image)}" alt="" loading="lazy">` : ""}</div><div class="bd">
  <span class="tag">${esc(serviceWords(h.services))}</span><h3>${esc(h.name)}</h3>
  <p class="muted">${esc([h.landmark, h.area, h.city].filter(Boolean).join(", "))}</p>
  ${h.hours ? `<p><b>Open</b> ${esc(h.hours)}</p>` : ""}${h.accepts ? `<p><b>Accepts</b> ${esc(h.accepts)}</p>` : ""}
  <div class="ppl"><div><b>Hub director</b>${esc(h.director_name || "To be appointed")}</div><div><b>Hub lead</b>${esc(h.lead_name || "To be appointed")}</div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="${mapsLink(h)}" target="_blank" rel="noopener">Directions</a>${wa ? `<a class="btn sm quiet" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}</div></div></article>`;
}
function select(id, scroll) { st.sel = id; $$("#map .pin").forEach(g => g.classList.toggle("on", g.dataset.id === id)); $$(".hub").forEach(c => c.classList.toggle("on", c.dataset.id === id)); if (scroll) document.getElementById("hub-" + id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); }
function render() {
  const l = filtered(); drawMap(l);
  $("#count").textContent = hubs.length ? `${l.length} of ${hubs.length} hubs` : "";
  $("#list").innerHTML = l.length ? l.map(card).join("") : hubs.length
    ? emptyState({ art: "search", title: "No hub matches yet", text: "Try another city or service. New hubs open as hosts sign up.", actions: [{ href: "find.html", label: "Show all hubs" }], small: true })
    : emptyState({ art: "pin", title: "The first hubs are being checked", text: "Our Lab is confirming hosts in Accra first, then Kumasi, Takoradi, Cape Coast and Koforidua.", actions: [{ href: "host.html", label: "Suggest a hub" }], small: true });
  $$(".hub").forEach(c => c.onclick = e => { if (!e.target.closest("a")) select(c.dataset.id, false); });
}
render();
