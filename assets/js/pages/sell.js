import { api, initPage, $, $$, esc, ghs, CITIES, CATEGORIES, options, toast, busy, errText, fieldErr, checkSvg, DEMO, emptyState } from "../core.js";
const me = await initPage();
const settings = await api.settings();
$("#commTxt").textContent = `The Lab invoices a ${Math.round(Number(settings.commission_rate) * 100)}% commission on completed sales only. No sale, no fee.`;
$("#ptsTxt").textContent = `Earn ${settings.points_per_sale_maker} points on every completed sale and spend them on workshops or rewards.`;
const app = $("#app");

if (!me) {
  $("#topAct").innerHTML = `<a class="btn" href="join.html?as=maker&next=sell.html">Join as a maker</a> <a class="btn quiet" href="join.html?mode=signin&next=sell.html">Sign in</a>`;
} else {
  const [maker, hubs] = await Promise.all([api.myMaker(), api.hubs()]);
  renderProfile(maker, hubs);
  if (maker) renderListings(maker, hubs);
}

function renderProfile(m, hubs) {
  const status = !m ? "" : m.approved ? `<span class="state ok">Approved: your products can go live</span>` : `<span class="state">Waiting for a Lab admin to approve your profile</span>`;
  app.innerHTML = `<section class="two" style="margin-top:var(--s6)"><div><h2>${m ? "Your maker profile" : "Set up your maker profile"}</h2><p class="muted">Buyers see this on every product. A Lab admin checks it before your products go live.</p>${status}</div>
  <form id="mf" class="card" novalidate>
    <label for="mName" style="margin-top:0">Business or trading name</label><input id="mName" required value="${esc(m?.business_name || "")}">
    <div class="row2"><div><label for="mKind">I am a</label><select id="mKind">${options(["Upcycler", "Tailor", "Trainer", "Organisation"], m?.kind || "Upcycler")}</select></div><div><label for="mCity">City</label><select id="mCity">${options(CITIES, m?.city || me.city || "Accra")}</select></div></div>
    <div class="row2"><div><label for="mArea">Area</label><input id="mArea" value="${esc(m?.area || "")}" placeholder="Adabraka"></div><div><label for="mHub">Nearest hub</label><select id="mHub"><option value="">None yet</option>${hubs.map(h => `<option value="${esc(h.id)}"${m?.hub_id === h.id ? " selected" : ""}>${esc(h.name)}</option>`).join("")}</select></div></div>
    <label for="mBio">What you make</label><textarea id="mBio" rows="3" placeholder="Bags, jackets and caps from old jeans and wax print offcuts">${esc(m?.bio || "")}</textarea>
    <div class="row2"><div><label for="mWa">WhatsApp for buyers</label><input id="mWa" type="tel" inputmode="tel" value="${esc(m?.whatsapp || me.phone || "")}"></div><div><label for="mMomo">MoMo number for payments</label><input id="mMomo" type="tel" inputmode="tel" value="${esc(m?.momo_number || "")}"></div></div>
    <label for="mLink">Instagram, TikTok or website (optional)</label><input id="mLink" type="url" placeholder="https://" value="${esc(m?.link || "")}">
    <p style="margin-top:18px"><button class="btn" id="mBtn">${m ? "Save profile" : "Send for approval"}</button></p>
  </form></section>`;
  $("#mf").onsubmit = async e => {
    e.preventDefault(); if (!$("#mName").value.trim()) { fieldErr($("#mName"), true); toast("Kindly add your business name"); return; }
    const link = $("#mLink").value.trim();
    const rec = { business_name: $("#mName").value.trim(), kind: $("#mKind").value, city: $("#mCity").value, area: $("#mArea").value.trim(), hub_id: $("#mHub").value || null, bio: $("#mBio").value.trim(), whatsapp: $("#mWa").value.trim(), momo_number: $("#mMomo").value.trim(), link: /^https:\/\//i.test(link) ? link : "" };
    try { await busy($("#mBtn"), "Saving…", () => api.saveMaker(rec)); toast(m ? "Profile saved" : "Sent. A Lab admin will review it."); setTimeout(() => location.reload(), 900); } catch (err) { toast(errText(err)); }
  };
}

async function renderListings(m, hubs) {
  const sec = document.createElement("section"); sec.style.marginTop = "var(--s7)";
  sec.innerHTML = `<div class="sechead"><div><h2>Your listings</h2><p class="muted">Drafts are only visible to you. ${m.approved ? "" : "You can prepare drafts while you wait for approval."}</p></div><button class="btn" id="newP" type="button">Add a product</button></div><div class="stack" id="mine" style="display:flex;flex-direction:column;gap:12px"></div><div id="editor"></div>`;
  app.append(sec);
  const mine = await api.myProducts();
  $("#mine").innerHTML = mine.length ? mine.map(p => `<div class="mine fade">${p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="">` : `<img alt="">`}<div><h3>${esc(p.title)}</h3><p class="muted num">${ghs(p.price_ghs)} · ${p.quantity} in stock · <span class="state ${p.status === "live" ? "ok" : ""}">${{ draft: "Draft", live: "Live", sold_out: "Sold out", hidden: "Hidden" }[p.status]}</span></p></div><div class="a" style="display:flex;gap:8px"><button class="btn sm quiet" data-e="${esc(p.id)}">Edit</button><a class="btn sm quiet" href="product.html?id=${encodeURIComponent(p.id)}">View</a></div></div>`).join("") : emptyState({ art: "rail", title: "No listings yet", text: "Add your first product with a clear daylight photo. You can keep it as a draft until you are ready.", small: true });
  $("#newP").onclick = () => editor(null, m, hubs);
  $$("[data-e]").forEach(b => b.onclick = () => editor(mine.find(p => p.id === b.dataset.e), m, hubs));
}

function editor(p, m, hubs) {
  const ed = $("#editor");
  ed.innerHTML = `<form id="pf" class="card fade" style="margin-top:var(--s5)" novalidate><h3>${p ? "Edit product" : "New product"}</h3>
    <label for="pT">Title</label><input id="pT" required value="${esc(p?.title || "")}" placeholder="Denim and wax print tote">
    <div class="row2"><div><label for="pC">Category</label><select id="pC">${options(CATEGORIES, p?.category || "Bags")}</select></div><div><label for="pPr">Price (GHS)</label><input id="pPr" type="number" min="1" step="0.5" inputmode="decimal" value="${p?.price_ghs || ""}"></div></div>
    <div class="row2"><div><label for="pQ">Quantity</label><input id="pQ" type="number" min="0" inputmode="numeric" value="${p?.quantity ?? 1}"></div><div><label for="pH">Pickup hub</label><select id="pH"><option value="">Arrange with buyer</option>${hubs.map(h => `<option value="${esc(h.id)}"${(p?.hub_id || m.hub_id) === h.id ? " selected" : ""}>${esc(h.name)}</option>`).join("")}</select></div></div>
    <label for="pM">Made from</label><input id="pM" value="${esc(p?.materials || "")}" placeholder="Two old pairs of jeans, wax print lining">
    <label for="pD">Description</label><textarea id="pD" rows="3">${esc(p?.description || "")}</textarea>
    <p style="margin-top:8px"><button class="btn sm quiet" type="button" id="aiW">Draft the description for me</button> <span class="help" id="aiNote"></span></p>
    <label for="pF">Photos (up to 4)</label><label class="drop" for="pF"><span><b>Choose photos</b><br><span class="small muted">Daylight, plain background, the whole product</span></span></label><input id="pF" type="file" accept="image/*" multiple class="sr"><div class="prev" id="prev">${(p?.images || []).map(u => `<img src="${esc(u)}" alt="">`).join("")}</div>
    <label for="pS">Status</label><select id="pS">${options([["draft", "Draft (only you see it)"], ["live", "Live in the marketplace"], ["hidden", "Hidden"]], p?.status || "draft")}</select>${m.approved ? "" : `<p class="help">You can go live once a Lab admin approves your profile.</p>`}
    <p style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="pB">Save product</button>${p ? `<button class="btn quiet" type="button" id="pDel">Delete</button>` : ""}<button class="btn quiet" type="button" id="pX">Close</button></p></form>`;
  ed.scrollIntoView({ behavior: "smooth", block: "start" });
  let files = [];
  $("#pF").onchange = e => { files = [...e.target.files].slice(0, 4); $("#prev").innerHTML = files.map(f => `<img src="${URL.createObjectURL(f)}" alt="">`).join(""); };
  $("#pX").onclick = () => ed.innerHTML = "";
  $("#pDel") && ($("#pDel").onclick = async e => { const b = e.currentTarget; if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Tap again to delete"; setTimeout(() => { b.dataset.armed = ""; b.textContent = "Delete"; }, 4000); return; } await api.deleteProduct(p.id); toast("Deleted"); location.reload(); });
  $("#aiW").onclick = async () => {
    const what = [$("#pT").value, $("#pM").value].filter(Boolean).join(". "); if (!what) { fieldErr($("#pT"), true); toast("Add a title first"); return; }
    try { const r = await busy($("#aiW"), "Writing…", async () => api.ai("listing", { what, image: files[0] ? await toB64(files[0]) : null })); $("#pD").value = r.description || ""; $("#aiNote").textContent = r.price_note ? `Suggested price ${ghs(r.price_low_ghs)} to ${ghs(r.price_high_ghs)}. ${r.price_note}` : ""; } catch (err) { $("#aiNote").textContent = errText(err); }
  };
  $("#pf").onsubmit = async e => {
    e.preventDefault(); let bad = false;
    if (!$("#pT").value.trim()) { fieldErr($("#pT"), true); bad = true; }
    if (!(+$("#pPr").value > 0)) { fieldErr($("#pPr"), true); bad = true; }
    if (bad) { toast("Kindly add a title and a price"); return; }
    const rec = { title: $("#pT").value.trim(), category: $("#pC").value, price_ghs: +$("#pPr").value, quantity: Math.max(0, Math.round(+$("#pQ").value || 0)), hub_id: $("#pH").value || null, materials: $("#pM").value.trim(), description: $("#pD").value.trim(), status: $("#pS").value, city: m.city };
    if (p) rec.id = p.id;
    try { await busy($("#pB"), "Saving…", () => api.saveProduct(rec, files)); ed.innerHTML = `<div class="done fade" style="margin-top:var(--s5)">${checkSvg}<div><h3 style="margin:0 0 6px">Saved</h3><p class="muted" style="margin:0">${rec.status === "live" ? "It is now in the marketplace." : "Saved as " + (rec.status === "draft" ? "a draft." : "hidden.")}</p></div></div>`; setTimeout(() => location.reload(), 1200); } catch (err) { toast(errText(err)); }
  };
}
async function toB64(f) { const { shrinkImage } = await import("../core.js"); const b = await shrinkImage(f, 1024, "image/jpeg"); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(b); }); }
