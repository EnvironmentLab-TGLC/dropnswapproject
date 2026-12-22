import { api, initPage, $, CATEGORIES, CITIES, chipRow, options, productCard, skeleton, reduce, qs, emptyState } from "../core.js";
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
  $("#list").innerHTML = l.length ? l.map(productCard).join("") : all.length
    ? emptyState({ art: "search", title: "Nothing matches that yet", text: "Try another category or city, or clear your search to see every product.", actions: [{ id: "clear", label: "Show everything" }] })
    : emptyState({ art: "rail", title: "The first products are on their way", text: "Makers are setting up their shops. Are you a tailor or upcycler? List what you make and be among the first sellers.", actions: [{ href: "sell.html", label: "Sell with us" }, { href: "find.html", label: "Find a hub", quiet: true }] });
  $("#list [data-empty-act=clear]")?.addEventListener("click", () => { st.cat = "All"; st.city = "All"; st.q = ""; $("#q").value = ""; $("#qClr").classList.add("hidden"); $("#city").value = "All"; chipRow($("#cats"), [["All", "Everything"], ...CATEGORIES.map(c => [c, c])], "All", v => { st.cat = v; render(); }); render(); });
}
render();
addEventListener("claude:export", e => e.detail?.setRows?.("#list", all.map(p => ({ Title: p.title, Category: p.category, Price: p.price_ghs, City: p.city, Maker: p.maker?.business_name }))));
