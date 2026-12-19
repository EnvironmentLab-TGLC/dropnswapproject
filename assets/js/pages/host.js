import { api, initPage, $, $$, CITIES, SERVICES, options, tick, fieldErr, shake, toast, busy, errText, checkSvg } from "../core.js";
const me = await initPage();
$("#fCity").innerHTML = options(CITIES, me?.city || "Accra");
$("#svc").innerHTML = SERVICES.map(([v, l]) => `<label class="cb"><input type="checkbox" value="${v}">${tick}${l}</label>`).join("");
if (!me) $("#ho").innerHTML = `<p class="help" style="margin-top:12px">You will be asked to sign in or join free when you send this.</p>`;
["fName", "fArea"].forEach(id => $("#" + id).addEventListener("blur", e => fieldErr(e.target, !e.target.value.trim())));
$("#hf").onsubmit = async e => {
  e.preventDefault();
  const services = $$("#svc input:checked").map(i => i.value);
  let bad = false;
  ["fName", "fArea"].forEach(id => { const b = !$("#" + id).value.trim(); fieldErr($("#" + id), b); bad ||= b; });
  $("#svcErr").classList.toggle("hidden", !!services.length); if (!services.length) { shake($("#svc")); bad = true; }
  $("#okErr").classList.toggle("hidden", $("#fOk").checked); if (!$("#fOk").checked) { shake($("#fOk").closest(".cb")); bad = true; }
  if (bad) { toast("Kindly fix the highlighted fields"); return; }
  if (!me) { location.href = "join.html?next=host.html"; return; }
  const s = { name: $("#fName").value.trim(), services, city: $("#fCity").value, area: $("#fArea").value.trim(), landmark: $("#fLand").value.trim(), hours: $("#fHours").value.trim(), host: $("#fHost").value.trim(), whatsapp: $("#fWa").value.trim(), accepts: $("#fAcc").value.trim(), host_agreed: true };
  try {
    await busy($("#hb"), "Sending…", () => api.suggestHub(s));
    $("#hf").classList.add("hidden");
    $("#ho").innerHTML = `<div class="done fade">${checkSvg}<div><h2 style="margin:0 0 6px">Thank you, we have it</h2><p class="muted" style="margin:0">A Lab member will call the host, complete the four checks and name a hub director and lead.</p><p style="margin:10px 0 0"><button class="btn quiet sm" type="button" id="again">Suggest another place</button></p></div></div>`;
    $("#again").onclick = () => { $("#hf").reset(); $("#hf").classList.remove("hidden"); $("#ho").innerHTML = ""; };
  } catch (err) { toast(errText(err)); }
};
