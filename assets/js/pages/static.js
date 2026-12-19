import { initPage, $, LAB_WHATSAPP, waLink } from "../core.js";
await initPage();
const wa = waLink(LAB_WHATSAPP);
document.querySelectorAll("[data-lab-wa]").forEach(a => { if (wa) { a.href = wa; a.classList.remove("hidden"); } });
