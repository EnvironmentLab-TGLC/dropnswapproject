import { api, initPage, $, CITIES, options, fieldErr, toast, busy, errText, checkSvg, qs, DEMO, esc } from "../core.js";
const me = await initPage();
const next = (qs("next") || "account.html").replace(/^[/\\]+/, "").replace(/^https?:.*$/i, "account.html");
if (me) location.replace(next);
$("#uCity").innerHTML = options(CITIES, "Accra");
const tab = up => { $("#tUp").setAttribute("aria-selected", up); $("#tIn").setAttribute("aria-selected", !up); $("#up").classList.toggle("hidden", !up); $("#in").classList.toggle("hidden", up); $("#jt").textContent = up ? "Join free" : "Welcome back"; $("#out").innerHTML = ""; };
$("#tUp").onclick = () => tab(true); $("#tIn").onclick = () => tab(false);
if (qs("mode") === "signin") tab(false);
if (qs("as") === "maker") document.querySelector('input[value=maker]').checked = true;
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
["uName", "uEmail", "uPass", "iEmail", "iPass"].forEach(id => $("#" + id).addEventListener("blur", e => { const v = e.target.value.trim(); fieldErr(e.target, !v || (e.target.type === "email" && !emailOk(v)) || (id === "uPass" && v.length < 8)); }));

$("#up").onsubmit = async e => {
  e.preventDefault();
  const f = { full_name: $("#uName").value.trim(), phone: $("#uPhone").value.trim(), city: $("#uCity").value, email: $("#uEmail").value.trim().toLowerCase(), password: $("#uPass").value };
  const asMaker = document.querySelector('input[name=as]:checked').value === "maker";
  let bad = false;
  if (!f.full_name) { fieldErr($("#uName"), true); bad = true; }
  if (!emailOk(f.email)) { fieldErr($("#uEmail"), true); bad = true; }
  if (f.password.length < 8) { fieldErr($("#uPass"), true); bad = true; }
  if (!$("#uOk").checked) { fieldErr($("#uOk").closest(".cb"), true); bad = true; }
  if (bad) { toast("Kindly fix the highlighted fields"); return; }
  try {
    const r = await busy($("#upBtn"), "Creating…", () => api.signUp(f));
    const dest = asMaker ? "sell.html" : next;
    if (r.needsConfirm) $("#out").innerHTML = `<div class="done fade" style="margin-top:20px">${checkSvg}<div><h3 style="margin:0 0 6px">Check your email</h3><p class="muted" style="margin:0">We sent a link to ${esc(f.email)}. Open it to finish joining${asMaker ? ", then set up your maker profile" : ""}.</p></div></div>`;
    else location.href = dest;
  } catch (err) { toast(errText(err)); }
};
$("#in").onsubmit = async e => {
  e.preventDefault(); const em = $("#iEmail").value.trim(), pw = $("#iPass").value;
  if (!emailOk(em)) { fieldErr($("#iEmail"), true); return; }
  try { await busy($("#inBtn"), "Signing in…", () => api.signIn(em, pw)); location.href = next; } catch (err) { shakeAll(); toast(errText(err)); }
};
const shakeAll = () => fieldErr($("#iPass"), true);
$("#forgot").onclick = async () => { const em = $("#iEmail").value.trim(); if (!emailOk(em)) { fieldErr($("#iEmail"), true); toast("Type your email first"); return; } try { await api.resetPassword(em); toast("If that email has an account, a reset link is on its way"); } catch (err) { toast(errText(err)); } };
if (DEMO) $("#out").innerHTML = `<p class="help" style="margin-top:16px">Demo mode: accounts are saved only in this browser. To try each role, use the "View as" menu at the top.</p>`;
