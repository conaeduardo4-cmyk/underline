(() => {
const S = window.SITO, $ = q => document.querySelector(q);
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- la discesa: un fotogramma del gioco per ogni tratto di pagina */
const TOT = 80, box = $("#discesa"), film = $("#film"), cx = film.getContext("2d");
const picc = innerWidth * devicePixelRatio < 1000, tipo = picc ? "p" : "d";
const foto = []; let ultimo = -1, chiesto = 0, fuoco = .5;
async function rullo(n) {      // ogni rullo riempie i vuoti di quello prima: si puo' scorrere subito
  const t = window.FILM[tipo][n]; if (!t) return;
  const b = await (await fetch(`film/${tipo}${n}.bin`)).blob();
  await Promise.all(t.map(async ([i, da, l]) => {
    const f = new Image(); f.src = URL.createObjectURL(b.slice(da, da + l, "image/webp")); await f.decode(); f.ok = true; foto[i] = f;
    if (Math.abs(i - chiesto) < 9) { ultimo = -1; disegna(); }
  }));
  return rullo(n + 1);
}
function vicino(i) { for (let d = 0; d < TOT; d++) { if (foto[i - d]?.ok) return i - d; if (foto[i + d]?.ok) return i + d; } return -1; }
function disegna() {
  const i = vicino(chiesto); if (i < 0 || i === ultimo) return; ultimo = i;
  const f = foto[i], W = film.width, H = film.height, k = Math.max(W / f.naturalWidth, H / f.naturalHeight), w = f.naturalWidth * k, h = f.naturalHeight * k;
  cx.drawImage(f, (W - w) * fuoco, (H - h) / 2, w, h);
}
function misura() {
  const r = film.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
  film.width = Math.round(r.width * d); film.height = Math.round(r.height * d); ultimo = -1; disegna();
}
function scorri() {
  const r = box.getBoundingClientRect(), corsa = r.height - innerHeight, k = corsa > 10 ? lim(-r.top / corsa, 0, 1) : 0;
  chiesto = Math.round(k * (TOT - 1)); fuoco = .5 + .3 * lim((k - .86) / .12, 0, 1); if (k > .86) ultimo = -1;      // alla fine si guarda verso il treno
  disegna();
  $("#titolo").style.opacity = lim(1 - k * 9, 0, 1); $("#titolo").style.visibility = k > .12 ? "hidden" : "visible";
  $("#arrivo").style.opacity = lim((k - .93) * 20, 0, 1);
  $(".testa").classList.toggle("piena", r.bottom < 80);
}
let att = false;
addEventListener("scroll", () => { if (!att) { att = true; requestAnimationFrame(() => { att = false; scorri(); }); } }, { passive: true });
addEventListener("resize", () => { misura(); scorri(); sezione(); });
if (!calmo) rullo(0).catch(() => {});      // senza rete o aperto da file resta la foto di partenza

/* ---------- il profilo della linea */
const svg = $("#sezione"), cur = $("#fermata"), NS = "http://www.w3.org/2000/svg";
let ql = "A", X, Y, treno = null, pos = 0, anim = 0;
const el = (n, a, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
function sezione() {
  const L = window.LINEE[ql], W = svg.clientWidth, H = svg.clientHeight, pt = L.pt, s0 = pt[0][0], s1 = pt[pt.length - 1][0];
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.replaceChildren();
  const alto = Math.max(...pt.map(p => p[2])), basso = Math.min(...pt.map(p => p[1]));
  const m = Math.max(20, W * .05); X = s => m + (s - s0) / (s1 - s0) * (W - 2 * m); Y = y => H * .20 + (alto - y) / (alto - basso) * (H * .62);
  const riga = (i) => pt.map((p, n) => (n ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[i]).toFixed(1)).join("");
  const g = el("linearGradient", { id: "terra", x1: 0, x2: 0, y1: 0, y2: 1 }, el("defs", {})); el("stop", { offset: 0, "stop-color": "#6d5543" }, g); el("stop", { offset: 1, "stop-color": "#3b2e25" }, g);
  const sup = pt.map(p => `L${X(p[0]).toFixed(1)} ${Y(p[2]).toFixed(1)}`).join("");
  el("path", { d: `M0 ${H}L0 ${Y(pt[0][2]).toFixed(1)}${sup}L${W} ${Y(pt[pt.length - 1][2]).toFixed(1)}L${W} ${H}Z`, fill: "url(#terra)" });
  if (ql === "A") {      // il Tevere sotto il ponte
    const y = Y(pt.find(p => p[0] === 13370)[2]), a = X(13262), b = X(13478); el("rect", { x: a, y: y - 5, width: b - a, height: 6, fill: "#6f9a8d" });
  }
  el("path", { d: riga(1), fill: "none", stroke: "#1b1512", "stroke-width": 13, "stroke-linejoin": "round", "stroke-linecap": "round" });
  el("path", { d: riga(1), fill: "none", stroke: ql === "A" ? "#ff6a1a" : "#5aa9ff", "stroke-width": 5, "stroke-linejoin": "round", "stroke-linecap": "round" });
  L.st.forEach((q, i) => { const p = quota(q[1]); el("line", { x1: X(q[1]), x2: X(q[1]), y1: Y(p[1]), y2: Y(p[0]), stroke: "#f5f1e8", "stroke-width": 1.5, opacity: .35, "data-i": i }); el("circle", { cx: X(q[1]), cy: Y(p[0]), r: 4.5, fill: "#f5f1e8" }); });
  treno = el("g", {}); el("line", { id: "pozzo", stroke: "#f5f1e8", "stroke-width": 3 }, treno); el("circle", { id: "dot", r: 10, fill: "#f5f1e8", stroke: "#7c1f3b", "stroke-width": 5 }, treno);
  const n = L.st.length; [0, n - 1].forEach(i => { const t = el("text", { x: X(L.st[i][1]), y: Math.min(...pt.filter(p => Math.abs(X(p[0]) - X(L.st[i][1])) < 96 && (i ? p[0] <= L.st[i][1] : p[0] >= L.st[i][1])).map(p => Y(p[2]))) - 14, "text-anchor": i ? "end" : "start", fill: "#1a1512", "font-size": 16, "font-weight": 600, "font-family": "Titillium,sans-serif" }); t.textContent = L.st[i][0]; });
  muovi(pos);
}
function quota(s) {
  const pt = window.LINEE[ql].pt; let i = 1; while (i < pt.length - 1 && pt[i][0] < s) i++;
  const a = pt[i - 1], b = pt[i], u = lim((s - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
function muovi(s) {
  pos = s; const p = quota(s), x = X(s), d = treno.querySelector("#dot"), l = treno.querySelector("#pozzo");
  d.setAttribute("cx", x); d.setAttribute("cy", Y(p[0])); l.setAttribute("x1", x); l.setAttribute("x2", x); l.setAttribute("y1", Y(p[0])); l.setAttribute("y2", Y(p[1]));
}
function vai(i, subito) {
  const L = window.LINEE[ql].st, q = L[i], da = pos, a = q[1]; cur.value = i; cur.setAttribute("aria-valuetext", q[0]);
  const dopo = L[i + 1], km = q[2] === 1 ? "un metro" : `${q[2]} metri`;
  $("#dove").textContent = `Il binario è circa ${km} sotto la strada.` + (dopo ? ` Prossima fermata ${dopo[0]}, fra ${((dopo[1] - a) / 1000).toFixed(2).replace(".", ",")} km.` : " Capolinea.");
  scrivi(q[0]); cancelAnimationFrame(anim);
  if (subito || calmo) return muovi(a);
  const t0 = performance.now(), T = lim(Math.abs(a - da) / 6, 220, 900);
  (function passo(t) { const u = lim((t - t0) / T, 0, 1), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; muovi(da + (a - da) * e); if (u < 1) anim = requestAnimationFrame(passo); })(t0);
}
cur.addEventListener("input", () => vai(+cur.value));
function sotto(e) {      // il dito o il mouse sceglie la fermata piu' vicina
  const r = svg.getBoundingClientRect(), x = e.clientX - r.left, L = window.LINEE[ql].st; let b = 0; L.forEach((q, i) => { if (Math.abs(X(q[1]) - x) < Math.abs(X(L[b][1]) - x)) b = i; }); if (b !== +cur.value) vai(b);
}
$("#profilo").addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) sotto(e); });
$("#profilo").addEventListener("pointerdown", e => { sotto(e); e.preventDefault(); cur.focus({ preventScroll: true }); });
document.querySelectorAll("[data-linea]").forEach(b => b.addEventListener("click", () => {
  ql = b.dataset.linea; document.querySelectorAll("[data-linea]").forEach(c => c.setAttribute("aria-pressed", c === b)); cancelAnimationFrame(anim);
  cur.max = window.LINEE[ql].st.length - 1; const i = ql === "A" ? 19 : 0; pos = window.LINEE[ql].st[i][1]; sezione(); vai(i, true);
}));

/* ---------- il display, con gli stessi caratteri del gioco */
function scrivi(t) {
  const c = $("#led"), g = c.getContext("2d"), F = window.LED, P = 9, N = 128, R = 13;
  c.width = N * P; c.height = R * P; g.fillStyle = "#0b0b0a"; g.fillRect(0, 0, c.width, c.height);
  t = t.toUpperCase().replace("/", " "); let on = new Set();
  const w = [...t].map(q => q === " " ? 3 : 5), tot = w.reduce((a, b) => a + b + 1, -1); let x0 = Math.max(1, Math.floor((N - tot) / 2));
  [...t].forEach((q, i) => { const m = F[q] || F[" "]; if (q !== " ") for (let y = 0; y < 7; y++) { const r = parseInt(m.substr(y * 2, 2), 16); for (let x = 0; x < 5; x++) if (r >> (4 - x) & 1) on.add((x0 + x) + "," + (y + 3)); } x0 += w[i] + 1; });
  for (let y = 0; y < R; y++) for (let x = 0; x < N; x++) { g.fillStyle = on.has(x + "," + y) ? "#ffa42e" : "#1d1a16"; g.beginPath(); g.arc((x + .5) * P, (y + .5) * P, P * .43, 0, 7); g.fill(); }
}

/* ---------- link, trailer, download */
const idv = (S.trailer.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
if (idv) {
  document.querySelectorAll("[data-se=trailer]").forEach(e => e.hidden = false);
  const b = document.createElement("button"); b.type = "button"; b.innerHTML = "<span>Guarda il trailer</span>"; $("#schermo").append(b);
  b.onclick = () => { const f = document.createElement("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${idv}?autoplay=1&rel=0`; f.title = "Trailer di Underline"; f.allow = "autoplay; fullscreen; encrypted-media"; f.allowFullscreen = true; $("#schermo").replaceChildren(f); };
}
[["YouTube", S.canale], ["Discord", S.discord]].forEach(([n, u]) => { if (u) { const a = document.createElement("a"); a.href = u; a.textContent = n; $("#link").append(a); } });

const stato = $("#stato"), tasto = $("#tasto");
function pronta(r) {
  const f = (r.assets || []).find(a => /\.exe$/i.test(a.name)) || (r.assets || []).find(a => /\.zip$/i.test(a.name)); if (!f) return presto();
  const v = (r.tag_name || "").replace(/^v/i, ""), d = new Date(r.published_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  stato.textContent = `Versione ${v} del ${d}, ${Math.round(f.size / 1048576)} MB.`; tasto.href = f.browser_download_url; tasto.hidden = false;
  const righe = (r.body || "").split(/\r?\n/).map(x => x.replace(/^\s*[-*#]+\s*/, "").replace(/[*_`]/g, "").trim()).filter(Boolean);
  if (righe.length) { const u = document.createElement("ul"); righe.forEach(x => { const l = document.createElement("li"); l.textContent = x; u.append(l); }); $("#novita").replaceChildren(u); $("#note").hidden = false; }
}
function presto() { stato.textContent = "In arrivo prossimamente. Il download comparirà qui."; }
function rotto() { stato.textContent = "Non riesco a leggere l'ultima versione da qui. La trovi su GitHub."; tasto.textContent = "Apri GitHub"; tasto.href = `https://github.com/${S.github}/releases/latest`; tasto.hidden = false; }
(async () => {
  try { const m = JSON.parse(sessionStorage.getItem("ul") || "null"); if (m && Date.now() - m.t < 6e5) return pronta(m.r); } catch {}
  try {
    const q = await fetch(`https://api.github.com/repos/${S.github}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (q.status === 404) return presto(); if (!q.ok) return rotto();
    const r = await q.json(); try { sessionStorage.setItem("ul", JSON.stringify({ t: Date.now(), r })); } catch {} pronta(r);
  } catch { rotto(); }
})();

misura(); pos = window.LINEE.A.st[19][1]; sezione(); vai(19, true); scorri();
document.fonts?.ready.then(sezione);
})();
