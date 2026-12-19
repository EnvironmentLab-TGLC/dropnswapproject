import { api, initPage, $, CATEGORIES, CITIES, chipRow, options, productCard, skeleton, reduce, qs } from "../core.js";
await initPage();
const st = { cat: qs("cat") || "All", city: qs("city") || "All", q: "", sort: "new" };
chipRow($("#cats"), [["All", "Everything"], ...CATEGORIES.map(c => [c, c])], st.cat, v => { st.cat = v; render(); });
$("#city").innerHTML = options([["All", "All cities"], ...CITIES.map(c => [c, c])], st.city);
$("#city").onchange = e => { st.city = e.target.value; render(); };
$("#sort").onchange = e => { st.sort = e.target.value; render(); };
$("#q").oninput = e => { st.q = e.target.value.toLowerCase(); $("#qClr").classList.toggle("hidden", !e.target.value); render(); };
$("#qClr").onclick = () => { const q = $("#q"); q.classList.add("dissolve"); setTimeout(() => { q.value = ""; q.classList.remove("dissolve"); st.q = ""; $("#qClr").classList.add("hidden"); render(); q.focus(); }, reduce ? 0 : 250); };
$("#list").innerHTML = skeleton(6);
const all = await api.products();
function render() {
  let l = all.filter(p => (st.cat === "All" || p.category === st.cat) && (st.city === "All" || p.city === st.city) && (!st.q || [p.title, p.description, p.materials, p.maker?.business_name].join(" ").toLowerCase().includes(st.q)));
  l.sort((a, b) => st.sort === "low" ? a.price_ghs - b.price_ghs : st.sort === "high" ? b.price_ghs - a.price_ghs : 0);
  l.sort((a, b) => (a.status === "sold_out") - (b.status === "sold_out"));
  $("#count").textContent = all.length ? `${l.length} of ${all.length} products` : "";
  $("#list").innerHTML = l.length ? l.map(productCard).join("") : `<div class="empty"><h3>${all.length ? "Nothing matches that yet" : "The first products are on their way"}</h3><p class="muted">${all.length ? "Try another category or city." : "Makers are setting up their shops."}</p><a class="btn" href="sell.html">Sell with us</a></div>`;
}
render();
addEventListener("claude:export", e => e.detail?.setRows?.("#list", all.map(p => ({ Title: p.title, Category: p.category, Price: p.price_ghs, City: p.city, Maker: p.maker?.business_name }))));
