import { api, initPage, $, $$, esc, ghs, qs, waLink, toast, busy, checkSvg, tick, fieldErr, errText } from "../core.js";
const me = await initPage();
const p = await api.product(qs("id"));
const box = $("#pv");
if (!p) { box.innerHTML = `<h1>This product is no longer listed</h1><p class="muted">It may have sold out or been removed by the maker.</p><a class="btn" href="market.html">Back to the marketplace</a>`; }
else {
  document.title = p.title + " · Drop & Swap Ghana";
  const [settings, hubs] = await Promise.all([api.settings(), api.hubs()]);
  const S = k => Number(settings[k]);
  const imgs = p.images?.length ? p.images : [];
  const wa = waLink(p.maker?.whatsapp);
  box.innerHTML = `<div class="crumb"><a href="index.html">Home</a> / <a href="market.html">Marketplace</a> / ${esc(p.title)}</div>
  <div class="pv">
    <div class="gal"><div class="main">${imgs[0] ? `<img id="mainImg" src="${esc(imgs[0])}" alt="${esc(p.title)}" width="1200" height="900">` : ""}</div>
      ${imgs.length > 1 ? `<div class="thumbs" role="group" aria-label="Photos">${imgs.map((u, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Photo ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join("")}</div>` : ""}</div>
    <div>
      <span class="tag">${esc(p.category)}</span>
      <h1 style="margin-top:6px">${esc(p.title)}</h1>
      <div class="price num">${p.status === "sold_out" ? "Sold out" : ghs(p.price_ghs)}</div>
      ${p.description ? `<p style="margin-top:12px">${esc(p.description)}</p>` : ""}
      ${p.materials ? `<p class="muted"><b>Made from</b> ${esc(p.materials)}</p>` : ""}
      <p class="muted">${esc(p.maker?.business_name || "")}, ${esc(p.city)}${p.hub ? ` · pickup at ${esc(p.hub.name)}` : ""}</p>
      ${wa ? `<a class="more" href="${wa}" target="_blank" rel="noopener">Ask the maker on WhatsApp <span>→</span></a>` : ""}
      <div class="order" id="orderBox"></div>
    </div>
  </div>`;
  $$(".thumbs button").forEach(b => b.onclick = () => { $("#mainImg").src = imgs[b.dataset.i]; $$(".thumbs button").forEach(x => x.setAttribute("aria-pressed", x === b)); });

  const ob = $("#orderBox");
  if (p.status !== "live") ob.innerHTML = `<p style="margin:0">This product is sold out. <a href="market.html">See similar products</a></p>`;
  else if (!me) ob.innerHTML = `<h3>Order this</h3><p class="muted">Sign in to order and to use your points as credit.</p><a class="btn" href="join.html?next=${encodeURIComponent("product.html?id=" + p.id)}">Sign in or join free</a>`;
  else if (me.id === p.maker_id) ob.innerHTML = `<p style="margin:0">This is your product. <a href="sell.html">Manage your listings</a></p>`;
  else {
    const minPts = S("min_points_credit"), rate = S("ghs_per_point"), share = S("max_credit_share");
    ob.innerHTML = `<h3>Order this</h3>
    <form id="of" novalidate>
      <div class="row2"><div><label for="oq">Quantity</label><input id="oq" type="number" min="1" max="${p.quantity}" value="1" inputmode="numeric"><p class="help num">${p.quantity} available</p></div>
      <div><label for="op">Pickup</label><select id="op">${hubs.filter(h => h.city === p.city).map(h => `<option>${esc(h.name)}</option>`).join("")}<option>Arrange with the maker</option></select></div></div>
      ${me.balance >= minPts ? `<div class="cbs" style="margin-top:16px"><label class="cb"><input type="checkbox" id="ou">${tick}Use my points (${me.balance.toLocaleString("en-GB")} available)</label></div><div id="ptsRow" class="hidden"><label for="opts">Points to use</label><input id="opts" type="number" min="${minPts}" step="10" inputmode="numeric"><p class="help">At least ${minPts}. Points can pay up to ${Math.round(share * 100)}% of the order.</p></div>` : `<p class="help">You have ${me.balance} points. From ${minPts} points you can use them as credit.</p>`}
      <label for="on">Note to the maker (optional)</label><input id="on" placeholder="Colour, size or a good time to collect">
      <div style="margin-top:16px"><div class="sum"><span>Price</span><span class="num" id="sP"></span></div><div class="sum"><span>Points credit</span><span class="num" id="sC">GHS 0</span></div><div class="sum total"><span>You pay the maker</span><span class="num" id="sT"></span></div></div>
      <p class="help">You pay the maker directly, on pickup or by MoMo, once they accept. Nothing is charged in the app.</p>
      <p style="margin-top:16px"><button class="btn" id="ob">Send order request</button></p>
    </form>`;
    const calc = () => { const q = Math.max(1, Math.min(p.quantity, +$("#oq").value || 1)); const total = p.price_ghs * q; let pts = $("#ou")?.checked ? (+$("#opts").value || 0) : 0; const maxPts = Math.floor(Math.min(me.balance, total * share / rate) / 10) * 10; if ($("#opts")) $("#opts").max = maxPts; const credit = Math.round(pts * rate * 100) / 100; $("#sP").textContent = ghs(total); $("#sC").textContent = "− " + ghs(credit); $("#sT").textContent = ghs(Math.max(0, total - credit)); return { q, pts, total, credit, maxPts }; };
    $("#oq").oninput = calc; $("#opts") && ($("#opts").oninput = calc);
    $("#ou") && ($("#ou").onchange = e => { $("#ptsRow").classList.toggle("hidden", !e.target.checked); if (e.target.checked) { const { maxPts } = calc(); $("#opts").value = Math.max(minPts, Math.min(maxPts, minPts)); } calc(); });
    calc();
    $("#of").onsubmit = async e => {
      e.preventDefault(); const { q, pts, credit, total, maxPts } = calc();
      if (pts && (pts < minPts || pts > maxPts)) { fieldErr($("#opts"), true); toast(maxPts < minPts ? "This order is too small to use points" : `Use between ${minPts} and ${maxPts} points`); return; }
      try { await busy($("#ob"), "Sending…", () => api.placeOrder({ product_id: p.id, quantity: q, points: pts, pickup: $("#op").value, note: $("#on").value.trim() }));
        ob.innerHTML = `<div class="done fade" style="background:none;padding:0">${checkSvg}<div><h3 style="margin:0 0 6px">Order request sent</h3><p class="muted" style="margin:0">${esc(p.maker?.business_name || "The maker")} will accept it and arrange pickup. You will pay ${ghs(total - credit)}.</p><p style="margin:10px 0 0"><a class="btn quiet sm" href="account.html#orders">See my orders</a></p></div></div>`;
      } catch (err) { toast(errText(err)); }
    };
  }
}
