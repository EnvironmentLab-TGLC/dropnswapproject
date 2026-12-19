import { api, initPage, $, esc, shrinkImage, busy, errText } from "../core.js";
const me = await initPage();
let blob = null;
const ROUTE = { swap: ["Swap it", "Clean and wearable: take it to a hub or a swap."], repair: ["Repair it", "A tailor can fix this so it can be worn again."], upcycle: ["Upcycle it", "The fabric is useful: a maker can turn it into something new."], recycle: ["Recycle it", "Too worn to wear or remake. The hub sorts it for fibre collection."], keep_home: ["Kindly keep at home", "Hubs do not accept this item."], unclear: ["Not sure from this photo", "Try a clearer photo of the whole garment in daylight."] };
$("#sf").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { blob = await shrinkImage(f, 1024, "image/jpeg"); $("#si").src = URL.createObjectURL(blob); $("#si").classList.remove("hidden"); $("#sh").classList.add("hidden"); $("#sb").disabled = false; } catch { $("#so").innerHTML = `<p style="margin:0">That photo could not be opened. Kindly try a JPEG or PNG.</p>`; } };
$("#sb").onclick = async () => {
  if (!blob) return;
  if (!me) { $("#so").innerHTML = `<p>Sign in to use the photo check.</p><a class="btn" href="join.html?next=bring.html">Join free</a>`; return; }
  $("#so").innerHTML = `<div class="sk" style="padding:0;background:none"><i></i><i></i><i></i></div>`;
  try {
    const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
    const r = await busy($("#sb"), "Checking…", () => api.ai("sort", { image: b64 }));
    const R = ROUTE[r.route] || ROUTE.unclear;
    $("#so").innerHTML = `<div class="fade"><p class="small muted" style="margin:0">${esc(r.garment || "Your garment")}</p><div class="verdict">${esc(R[0])}</div><p>${esc(r.reason || R[1])}</p>${Array.isArray(r.tips) && r.tips.length ? `<ul>${r.tips.slice(0, 2).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}<p class="small muted">${esc(R[1])} A sorter at the hub makes the final call.</p><a class="btn" href="find.html">Find a hub</a></div>`;
  } catch (err) { $("#so").innerHTML = `<p style="margin:0">${esc(errText(err))}</p>`; }
};
