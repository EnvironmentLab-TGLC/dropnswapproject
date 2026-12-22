import { api, initPage, $, esc, fmtDate, today, skeleton, emptyState } from "../core.js";
await initPage();
$("#up").innerHTML = skeleton(2);
const ev = await api.events(); const t = today();
const up = ev.filter(e => e.event_date >= t).sort((a, b) => a.event_date < b.event_date ? -1 : 1), past = ev.filter(e => e.event_date < t);
$("#up").innerHTML = up.length ? up.map((e, i) => `<article class="card fade" style="animation-delay:${i * 40}ms"><span class="tag">${esc(fmtDate(e.event_date))}${e.time_text ? ", " + esc(e.time_text) : ""}</span><h3 style="margin-top:6px">${esc(e.title)}</h3><p class="muted" style="margin:0">${esc(e.venue)}, ${esc(e.city)}</p>${e.details ? `<p style="margin-top:10px">${esc(e.details)}</p>` : ""}${e.contact ? `<p class="small">Contact ${esc(e.contact)}</p>` : ""}</article>`).join("") : emptyState({ art: "calendar", title: "No swap dates announced yet", text: "The first dates appear here as soon as hosts confirm them. Schools, churches and offices can host one with us.", actions: [{ href: "host.html", label: "Offer to host a swap" }] });
$("#past").textContent = past.length ? `${past.length} swap${past.length > 1 ? "s" : ""} held.` : "The first swap is still to come.";
