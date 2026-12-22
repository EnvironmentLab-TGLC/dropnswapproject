import { api, initPage, $, esc, productCard, popCount, reduce, skeleton, emptyState } from "../core.js";
await initPage();

// hero word reveal
if (!reduce) { let i = 0; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) { f.append(w); return; } const s = document.createElement("span"); s.className = "w"; s.textContent = w; s.style.animationDelay = (i++ * 45) + "ms"; f.append(s); }); c.replaceWith(f); } else walk(c); }); walk($("#heroH")); }

$("#homeProducts").innerHTML = skeleton(4);
const [hubs, makers, products, impact, settings] = await Promise.all([api.hubs(), api.makers(), api.products(), api.impact(), api.settings()]);
const kept = impact.filter(l => ["dropped", "swapped", "repaired", "remade"].includes(l.kind)).reduce((a, l) => a + l.count, 0);
popCount($("#fHubs"), hubs.length); popCount($("#fMakers"), makers.length); popCount($("#fKept"), kept);

const live = products.filter(p => p.status === "live").slice(0, 4);
$("#homeProducts").innerHTML = live.length ? live.map(productCard).join("") : emptyState({ art: "rail", title: "The first products are on their way", text: "Local tailors and upcyclers are setting up their shops. Bags, jackets and repairs made from rescued clothes will appear here.", actions: [{ href: "sell.html", label: "Sell with us" }, { href: "join.html", label: "Join free", quiet: true }] });

const CITY = ["Accra", "Kumasi", "Takoradi", "Cape Coast", "Koforidua"];
const img = c => `assets/img/city-${c.toLowerCase().replace(" ", "-")}-800.webp`;
$("#homeCities").innerHTML = CITY.map(c => { const n = hubs.filter(h => h.city === c).length; return `<a class="city" href="find.html?city=${encodeURIComponent(c)}"><img src="${img(c)}" alt="" loading="lazy" width="800" height="450"><div class="cap"><b>${c}</b><span class="num">${n ? n + " hub" + (n > 1 ? "s" : "") : "Opening soon"}</span></div></a>`; }).join("");

const s = k => Number(settings[k]);
const rows = [["Each garment you drop at a hub", s("points_per_garment_dropped")], ["Attending a swap event", s("points_per_swap_attended")], ["Each repair job, for tailors", s("points_per_repair_job")], ["Each sale, for makers", s("points_per_sale_maker")], ["Each purchase, for buyers", s("points_per_purchase_buyer")]];
$("#earnRows").innerHTML = rows.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${v} points</td></tr>`).join("") + `<tr><td colspan="2" class="small muted">${Math.round(1 / s("ghs_per_point"))} points = GHS 1 of marketplace credit. Rates are set by the Lab and may change.</td></tr>`;
