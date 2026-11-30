/* Spesa a Due — logica dell'app (JavaScript semplice, nessuna build necessaria). */
"use strict";

/* ================= costanti ================= */
const CAT_KEYS = ["alimentari", "bevande", "snack", "pronti", "pulizia", "igiene", "casa", "farmacia", "animali", "altro"];
const CAT_COLOR = { alimentari: "#3E9B5F", bevande: "#2F86C9", snack: "#D9922E", pronti: "#A0522D", pulizia: "#17A2A2",
  igiene: "#B565C9", casa: "#6D6A9C", farmacia: "#D2475A", animali: "#7A8F2E", altro: "#8E9299" };
const CURRENCIES = ["CHF", "EUR", "USD", "GBP"];
const MAX_PHOTOS = 4;
const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h2l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/></svg>',
  share: '<svg class="share-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>'
};

/* ================= stato ================= */
const S = {
  lang: pickLang(), view: "loading", authMode: "login", err: null,
  user: null, member: null, house: null, partnerJoined: false,
  receipts: [], settles: [], rules: [], shopping: [],
  month: curMonth(), tab: "saldo"
};
let sb = null, channel = null, E = null, deferredInstall = null, installShown = false;

/* ================= utilità ================= */
function lsGet(k) { try { const v = localStorage.getItem("sad_" + k); return v === null ? null : JSON.parse(v); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem("sad_" + k, JSON.stringify(v)); } catch { /* storage non disponibile */ } }
function pickLang() {
  const saved = lsGet("lang"); if (saved && window.I18N[saved]) return saved;
  const nav = (navigator.language || "it").slice(0, 2).toLowerCase();
  return window.I18N[nav] ? nav : "en";
}
function t(key, vars) {
  let s = (window.I18N[S.lang] && window.I18N[S.lang][key]) ?? window.I18N.it[key] ?? key;
  if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
  return s;
}
function catName(k) { return (window.CAT_TEXT[S.lang][k] || window.CAT_TEXT[S.lang].altro)[0]; }
function catDesc(k) { return (window.CAT_TEXT[S.lang][k] || window.CAT_TEXT[S.lang].altro)[1]; }
function catColor(k) { return CAT_COLOR[k] || CAT_COLOR.altro; }
function validCat(k) { return CAT_KEYS.includes(k) ? k : "altro"; }
function curMonth() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function today() { const d = new Date(); return curMonth() + "-" + String(d.getDate()).padStart(2, "0"); }
function shiftMonth(m, n) { let [y, mo] = m.split("-").map(Number); mo += n; while (mo < 1) { mo += 12; y--; } while (mo > 12) { mo -= 12; y++; } return y + "-" + String(mo).padStart(2, "0"); }
function locale() { return S.lang + (cur() === "CHF" ? "-CH" : ""); }
function monthName(m, short) {
  const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1, 1);
  return short ? d.toLocaleDateString(locale(), { month: "short" }).replace(".", "") : d.toLocaleDateString(locale(), { month: "long", year: "numeric" });
}
function fmtDate(s) { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: "numeric", month: "short" }); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function num(v) { if (typeof v === "number") return isFinite(v) ? v : 0; const n = parseFloat(String(v ?? "").replace(/[’'\s  ]/g, "").replace(",", ".")); return isFinite(n) ? n : 0; }
function r2(x) { return Math.round(x * 100) / 100; }
function r05(x) { return Math.round(x * 20) / 20; }
function cur() { return "CHF"; }
function money(n, withCur) {
  const v = r2(num(n)); const s = Math.abs(v).toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (withCur === false ? "" : cur() + " ") + (v < 0 ? "−" : "") + s;
}
function names() { return (S.house && S.house.names) || ["A", "B"]; }
function initial(i) { return (names()[i] || "?").trim().slice(0, 1).toUpperCase(); }
function normKey(s) { return String(s || "").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60); }
function toast(msg) { const el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3400); }
function $(id) { return document.getElementById(id); }
function errMsg(e) { return (e && (e.message || e.error_description || e.error)) || String(e); }

/* ================= calcoli ================= */
function sums(r) {
  let shared = 0; const p = [0, 0];
  for (const l of r.lines || []) { const a = num(l.amount); if (l.who === 0 || l.who === 1) p[l.who] += a; else shared += a; }
  return { shared, p, tot: shared + p[0] + p[1] };
}
/* > 0: la persona 1 (slot 1) deve alla persona 0 */
/* quota (0..1) delle righe in comuni a carico di "slot" per lo scontrino r */
function houseShare0() { const v = S.house && S.house.share0; return v === null || v === undefined || v === "" ? 50 : Math.min(100, Math.max(0, num(v))); }
function receiptShare0(r) { return r && r.share0 !== null && r.share0 !== undefined && r.share0 !== "" ? Math.min(100, Math.max(0, num(r.share0))) : houseShare0(); }
function shareOf(r, slot) { const p0 = receiptShare0(r) / 100; return slot === 0 ? p0 : 1 - p0; }
function pctLabel(p0) { const a = Math.round(p0 * 10) / 10, b = Math.round((100 - p0) * 10) / 10; return a + "/" + b; }
function balance() {
  let b = 0;
  for (const r of S.receipts) { const { shared, p } = sums(r); const P = r.paid_by === 1 ? 1 : 0, O = 1 - P; const owed = shared * shareOf(r, O) + p[O]; b += P === 0 ? owed : -owed; }
  for (const s of S.settles) { const a = num(s.amount); b += s.from_slot === 1 ? -a : a; }
  return b;
}
function inMonth(m) { return S.receipts.filter(r => (r.date || "").startsWith(m)); }
function monthStats(m) {
  const rs = inMonth(m); const cat = {}; let shared = 0; const paid = [0, 0], pers = [0, 0], cnt = [0, 0];
  for (const r of rs) {
    const P = r.paid_by === 1 ? 1 : 0; const s = sums(r); paid[P] += s.tot; cnt[P]++; pers[0] += s.p[0]; pers[1] += s.p[1];
    for (const l of r.lines || []) { if (l.who === 0 || l.who === 1) continue; const a = num(l.amount); shared += a; const k = validCat(l.cat); cat[k] = (cat[k] || 0) + a; }
  }
  return { rs, cat, shared, paid, pers, cnt };
}

/* ================= avvio ================= */
function getCfg() {
  const c = window.SPESA_CONFIG || {};
  return { url: (c.SUPABASE_URL || lsGet("cfg_url") || "").trim(), key: (c.SUPABASE_ANON_KEY || lsGet("cfg_key") || "").trim() };
}
async function start() {
  document.documentElement.lang = S.lang;
  registerSW();
  setupInstall();
  const { url, key } = getCfg();
  if (!url || !key) { S.view = "config"; render(); return; }
  if (!window.supabase || !window.supabase.createClient) { S.view = "error"; S.err = "supabase-js non caricato: controlla la connessione."; render(); return; }
  sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") { S.view = "newpw"; render(); return; }
    const prev = S.user && S.user.id; S.user = session ? session.user : null;
    if ((S.user && S.user.id) !== prev && S.view !== "newpw") afterAuth();
  });
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  if (S.view !== "newpw") afterAuth();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.view === "app") reloadAll(); });
}
async function afterAuth() {
  stopRealtime();
  if (!S.user) { S.view = "auth"; S.member = null; S.house = null; render(); return; }
  S.view = "loading"; render();
  const { data, error } = await sb.from("members").select("household_id,slot").eq("user_id", S.user.id).maybeSingle();
  if (error) { S.view = "error"; S.err = t("loadErr", { msg: error.message }); render(); return; }
  if (!data) { S.view = "onboard"; S.obMode = S.obMode || "create"; render(); return; }
  S.member = data;
  try { await reloadAll(true); } catch (e) { S.view = "error"; S.err = t("loadErr", { msg: errMsg(e) }); render(); return; }
  S.view = "app"; render(); startRealtime();
}
async function fetchAll(table, cols, order) {
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    let q = sb.from(table).select(cols).eq("household_id", S.member.household_id).range(from, from + page - 1);
    if (order) q = q.order(order, { ascending: false });
    const { data, error } = await q; if (error) throw error;
    out.push(...data); if (data.length < page) break;
  }
  return out;
}
async function loadHouse() {
  const { data, error } = await sb.from("households").select("*").eq("id", S.member.household_id).single(); if (error) throw error; S.house = data; if (data.currency !== "CHF") throw new Error("La casa non è in CHF. Prima di aggiornare occorre convertire i dati storici; non verranno rietichettati automaticamente.");
  const m = await sb.from("members").select("slot").eq("household_id", S.member.household_id); S.partnerJoined = !m.error && m.data.length >= 2;
}
async function loadReceipts() { S.receipts = (await fetchAll("receipts", "id,store,date,total,paid_by,share0,lines,created_at,original_currency,original_total,fx_rate,fx_date,fx_source", "date")).map(r => ({ ...r, total: num(r.total), share0: r.share0 == null ? null : num(r.share0) })); }
async function loadSettles() { S.settles = (await fetchAll("settlements", "id,from_slot,amount,date,created_at", "date")).map(s => ({ ...s, amount: num(s.amount) })); }
async function loadRules() { const rows = await fetchAll("category_rules", "key,cat", null); S.rules = rows.map(r => [r.key, r.cat]); }
async function reloadAll(throwOnErr) {
  try { await Promise.all([loadHouse(), loadReceipts(), loadSettles(), loadRules(), loadShopping()]); render(); }
  catch (e) { if (throwOnErr) throw e; }
}
let reloadTimers = {};
function debounced(name, fn) { clearTimeout(reloadTimers[name]); reloadTimers[name] = setTimeout(() => fn().then(render).catch(() => {}), 400); }
function startRealtime() {
  const h = S.member.household_id;
  channel = sb.channel("house-" + h)
    .on("postgres_changes", { event: "*", schema: "public", table: "shopping_items", filter: "household_id=eq." + h }, () => debounced("shopping", loadShopping))
    .on("postgres_changes", { event: "*", schema: "public", table: "receipts", filter: "household_id=eq." + h }, () => debounced("r", loadReceipts))
    .on("postgres_changes", { event: "*", schema: "public", table: "settlements", filter: "household_id=eq." + h }, () => debounced("s", loadSettles))
    .on("postgres_changes", { event: "*", schema: "public", table: "households", filter: "id=eq." + h }, () => debounced("h", loadHouse))
    .on("postgres_changes", { event: "*", schema: "public", table: "members", filter: "household_id=eq." + h }, () => debounced("h", loadHouse))
    .subscribe();
}
function stopRealtime() { if (channel) { sb.removeChannel(channel); channel = null; } }

/* ================= render ================= */
function render() {
  const main = $("main"); const ae = document.activeElement;
  if (ae && main.contains(ae) && (ae.tagName === "INPUT" || ae.tagName === "SELECT") && S.view === "app") { S.pending = true; return; }
  S.pending = false;
  document.title = t("app");
  renderTabbar();
  if (S.view === "config") { main.innerHTML = configView(); bindConfig(); return; }
  if (S.view === "auth") { main.innerHTML = authView(); bindAuth(); return; }
  if (S.view === "newpw") { main.innerHTML = newPwView(); bindNewPw(); return; }
  if (S.view === "onboard") { main.innerHTML = onboardView(); bindOnboard(); return; }
  if (S.view === "error") { main.innerHTML = head() + `<div class="card empty"><b>${esc(t("errGeneric"))}</b>${esc(S.err)}<div style="margin-top:14px"><button class="btn" onclick="location.reload()">${esc(t("retry"))}</button></div></div>`; return; }
  if (S.view === "loading") { main.innerHTML = head() + `<div class="card empty"><div class="spinner" aria-hidden="true"></div>${esc(t("loading"))}</div>`; return; }
  let body = "";
  if (S.tab === "saldo") body = homeView();
  else if (S.tab === "lista") body = listView();
  else if (S.tab === "analisi") body = analysisView();
  else if (S.tab === "spesa") body = shoppingView();
  else body = settingsView();
  main.innerHTML = head(!["impostazioni", "spesa"].includes(S.tab)) + body;
  main.onclick = onClick; main.onchange = onChange;
}
function head(withMonth) {
  const sub = S.house ? esc(names()[0]) + " &amp; " + esc(names()[1]) : esc(t("tagline"));
  return `<header class="top"><div class="brand">${esc(t("app"))}<small>${sub}</small></div>${S.view === "app" ? `<button class="iconbtn" data-act="tab" data-tab="impostazioni" aria-label="${esc(t("settingsAria"))}">${ICON.gear}</button>` : ""}</header>` +
    (withMonth && S.view === "app" ? `<div class="month"><button data-act="mprev" aria-label="${esc(t("prevMonth"))}">‹</button><b>${esc(monthName(S.month))}</b><button data-act="mnext" aria-label="${esc(t("nextMonth"))}">›</button></div>` : "");
}
function langPicker() {
  return `<div class="langs" role="group" aria-label="${esc(t("language"))}">${Object.entries(window.LANGS).map(([k, n]) => `<button data-lang="${k}" aria-pressed="${S.lang === k}">${esc(n)}</button>`).join("")}</div>`;
}
function bindLang(root) { root.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => setLang(b.dataset.lang)); }
function setLang(l) { S.lang = l; lsSet("lang", l); document.documentElement.lang = l; render(); }
function renderTabbar() {
  const tb = $("tabbar");
  if (S.view !== "app") { tb.innerHTML = ""; tb.classList.add("hidden"); return; }
  tb.classList.remove("hidden");
  const tab = (k, l, i) => `<button class="tab" data-act="tab" data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ""}>${ICON[i]}${esc(t(l))}</button>`;
  tb.innerHTML = `<div class="in">${tab("saldo", "tabBalance", "home")}${tab("lista", "tabReceipts", "list")}<button class="scanbtn" data-act="new" aria-label="${esc(t("newReceiptAria"))}">${ICON.scan}</button>${tab("analisi", "tabStats", "chart")}${tab("spesa", "tabShopping", "cart")}</div>`;
  tb.onclick = onClick;
}

/* ---------- configurazione, accesso, primo avvio ---------- */
function configView() {
  return `<div class="auth"><div class="card"><h1>${esc(t("cfgTitle"))}</h1><div class="muted">${esc(t("cfgText"))}</div>
  <label class="f" for="cfgUrl">${esc(t("cfgUrl"))}<input class="t" id="cfgUrl" placeholder="https://xxxx.supabase.co" autocomplete="off" inputmode="url"></label>
  <label class="f" for="cfgKey">${esc(t("cfgKey"))}<input class="t" id="cfgKey" autocomplete="off"></label>
  <button class="btn primary wide" id="cfgGo">${esc(t("cfgSave"))}</button></div>${langPicker()}</div>`;
}
function bindConfig() {
  bindLang($("main"));
  $("cfgGo").onclick = () => {
    const url = $("cfgUrl").value.trim().replace(/\/+$/, ""), key = $("cfgKey").value.trim();
    if (!/^https:\/\//.test(url) || !key) { toast(t("cfgBad")); return; }
    lsSet("cfg_url", url); lsSet("cfg_key", key); location.reload();
  };
}
function authView() {
  const up = S.authMode === "signup";
  return `<div class="auth"><div class="card"><h1>${esc(t(up ? "signupTitle" : "loginTitle"))}</h1><div class="muted">${esc(t("tagline"))}</div>
  <form id="authForm" class="stack" novalidate>
  <label class="f" for="aEmail">${esc(t("email"))}<input class="t" id="aEmail" type="email" autocomplete="email" required></label>
  <label class="f" for="aPw">${esc(t("password"))}<input class="t" id="aPw" type="password" autocomplete="${up ? "new-password" : "current-password"}" minlength="6" required></label>
  <button class="btn primary wide" type="submit" id="aGo">${esc(t(up ? "signupBtn" : "loginBtn"))}</button></form>
  <button class="linkbtn" id="aToggle">${esc(t(up ? "toLogin" : "toSignup"))}</button>
  ${up ? "" : `<button class="linkbtn" id="aForgot">${esc(t("forgot"))}</button>`}
  </div>${langPicker()}</div>`;
}
function bindAuth() {
  bindLang($("main"));
  $("aToggle").onclick = () => { S.authMode = S.authMode === "signup" ? "login" : "signup"; render(); };
  if ($("aForgot")) $("aForgot").onclick = async () => {
    const email = $("aEmail").value.trim(); if (!email) { toast(t("needEmail")); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    toast(error ? t("authErr", { msg: error.message }) : t("resetSent"));
  };
  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("aEmail").value.trim(), password = $("aPw").value;
    if (password.length < 6) { toast(t("pwShort")); return; }
    const btn = $("aGo"); btn.disabled = true;
    try {
      if (S.authMode === "signup") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        if (!data.session) { toast(t("checkEmail")); S.authMode = "login"; render(); }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error;
      }
    } catch (err) { toast(t("authErr", { msg: errMsg(err) })); btn.disabled = false; }
  };
}
function newPwView() {
  return `<div class="auth"><div class="card"><h1>${esc(t("newPwTitle"))}</h1>
  <label class="f" for="npw">${esc(t("password"))}<input class="t" id="npw" type="password" autocomplete="new-password" minlength="6"></label>
  <button class="btn primary wide" id="npwGo">${esc(t("newPwBtn"))}</button></div></div>`;
}
function bindNewPw() {
  $("npwGo").onclick = async () => {
    const pw = $("npw").value; if (pw.length < 6) { toast(t("pwShort")); return; }
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) { toast(t("authErr", { msg: error.message })); return; }
    toast(t("pwSaved")); history.replaceState(null, "", location.pathname); S.view = "loading"; afterAuth();
  };
}
function onboardView() {
  const join = S.obMode === "join";
  return `<div class="auth"><div class="card"><h1>${esc(t("obTitle"))}</h1><div>${esc(t("obText"))}</div>
  <div class="seg" role="group"><button data-ob="create" aria-pressed="${!join}">${esc(t("obCreate"))}</button><button data-ob="join" aria-pressed="${join}">${esc(t("obJoin"))}</button></div>
  ${join ? `<label class="f" for="obCode">${esc(t("inviteCode"))}<input class="t num" id="obCode" autocapitalize="characters" maxlength="6" autocomplete="off"></label>
  <label class="f" for="obMe">${esc(t("myName"))}<input class="t" id="obMe" maxlength="24"></label>
  <button class="btn primary wide" id="obGo">${esc(t("joinBtn"))}</button>`
    : `<label class="f" for="obMe">${esc(t("myName"))}<input class="t" id="obMe" maxlength="24"></label>
  <label class="f" for="obOther">${esc(t("otherName"))}<input class="t" id="obOther" maxlength="24"></label>
  <label class="f" for="obCur">${esc(t("currency"))}<select class="t" id="obCur" disabled><option>CHF</option></select></label>
  <button class="btn primary wide" id="obGo">${esc(t("createBtn"))}</button>`}
  <button class="linkbtn" id="obOut">${esc(t("logout"))}</button></div>${langPicker()}</div>`;
}
function rpcError(e) {
  const m = errMsg(e);
  if (/invalid_code/.test(m)) return t("errInvalidCode");
  if (/household_full/.test(m)) return t("errFull");
  if (/already_member/.test(m)) return t("errAlready");
  return t("saveErr", { msg: m });
}
function bindOnboard() {
  const main = $("main"); bindLang(main);
  main.querySelectorAll("[data-ob]").forEach(b => b.onclick = () => { S.obMode = b.dataset.ob; render(); });
  $("obOut").onclick = () => sb.auth.signOut();
  $("obGo").onclick = async () => {
    const btn = $("obGo"); const me = $("obMe").value.trim();
    try {
      btn.disabled = true;
      if (S.obMode === "join") {
        const code = $("obCode").value.trim(); if (!code) { btn.disabled = false; toast(t("errInvalidCode")); return; }
        const { error } = await sb.rpc("join_household", { code, my_name: me || null }); if (error) throw error;
      } else {
        const other = $("obOther").value.trim(); if (!me || !other) { btn.disabled = false; toast(t("needNames")); return; }
        const { error } = await sb.rpc("create_household", { my_name: me, other_name: other, cur: "CHF" }); if (error) throw error;
      }
      afterAuth();
    } catch (e) { btn.disabled = false; toast(rpcError(e)); }
  };
}

/* ---------- viste principali ---------- */
function homeView() {
  const b = balance(), N = names();
  let bal;
  if (Math.abs(b) < 0.025) bal = `<div class="who">${esc(t("evenTitle"))}</div><div class="big num">${esc(money(0))}</div><div class="sub">${esc(t("evenSub"))}</div>`;
  else {
    const deb = b > 0 ? 1 : 0, cre = 1 - deb;
    const who = esc(t("owes", { a: "\u0001", b: "\u0002" })).replace("\u0001", `<span class="pill p${deb}">${esc(N[deb])}</span>`).replace("\u0002", `<span class="pill p${cre}">${esc(N[cre])}</span>`);
    bal = `<div class="who">${who}</div><div class="big num">${esc(money(Math.abs(b)))}</div>
    <div class="sub">${esc(t("balSub"))}${cur() === "CHF" ? " " + esc(t("balRound", { v: money(r05(Math.abs(b))) })) : ""}</div>
    <div class="row"><button class="btn primary" data-act="settle">${esc(t("settleBtn"))}</button></div>`;
  }
  const st = monthStats(S.month);
  const bud = budgets();
  const cats = Object.entries(st.cat);
  for (const k of Object.keys(bud)) if (!(k in st.cat)) cats.push([k, 0]);
  cats.sort((a, c) => c[1] - a[1] || (bud[c[0]] || 0) - (bud[a[0]] || 0));
  const max = Math.max(1, ...cats.map(c => c[1]));
  const catHtml = cats.length ? `<div class="bars">${cats.map(([k, v]) => budgetBar(k, v, bud[k], max)).join("")}</div>`
    : `<div class="empty"><b>${esc(t("emptyMonth", { m: monthName(S.month) }))}</b>${esc(t("emptyHint"))}</div>`;
  const alerts = S.month === curMonth() ? budgetAlerts(st.cat, bud) : "";
  const other = 1 - S.member.slot;
  const invite = S.partnerJoined ? "" : `<div class="card"><h3>${esc(t("invitePartner", { b: N[other] }))}</h3><div class="small" style="margin-bottom:10px">${esc(t("invitePartnerText", { b: N[other] }))}</div><div class="code">${esc(S.house.invite_code)}</div><div class="row" style="display:flex;gap:8px;margin-top:10px"><button class="btn" data-act="shareInvite">${esc(t("shareInvite"))}</button></div></div>`;
  return `<div class="stack">
  <div class="card balance">${bal}</div>
  ${alerts}
  ${invite}
  <div class="card"><h3>${esc(t("monthShared"))}</h3><div class="big num" style="font-size:28px">${esc(money(st.shared))}</div>
  <div class="small muted">${esc(t("splitInUse", { s: t("splitLabel", { a: N[0], pa: Math.round(houseShare0() * 10) / 10, b: N[1], pb: Math.round((100 - houseShare0()) * 10) / 10 }) }))}</div>
  <div class="split2" style="margin-top:12px">${[0, 1].map(i => `<div class="mini"><div class="l"><span class="pill p${i}">${esc(N[i])}</span></div><div class="v" style="margin-top:6px">${esc(money(st.paid[i]))}</div><div class="l">${esc(st.cnt[i] === 1 ? t("paid1") : t("paidN", { n: st.cnt[i] }))}</div></div>`).join("")}</div>
  ${(st.pers[0] || st.pers[1]) ? `<div class="small muted" style="margin-top:10px">${esc(t("personalExcl", { a: N[0], va: money(st.pers[0]), b: N[1], vb: money(st.pers[1]) }))}</div>` : ""}
  </div>
  ${financeCharts()}
  <div class="card"><h3>${esc(t("whereTitle"))}</h3>${catHtml}</div></div>`;
}
function budgets() {
  const b = (S.house && S.house.budgets) || {}; const out = {};
  for (const k of CAT_KEYS) { const v = num(b[k]); if (v > 0) out[k] = v; }
  return out;
}
function budgetLevel(v, b) { return !b ? "" : v > b + 0.004 ? "over" : v >= b * 0.8 ? "near" : "ok"; }
function budgetBar(k, v, b, max) {
  const lvl = budgetLevel(v, b);
  const color = lvl === "over" ? "var(--bad)" : lvl === "near" ? "var(--warn)" : catColor(k);
  const width = b ? Math.min(100, v / b * 100) : v / max * 100;
  const right = b ? `${esc(money(v, false))} <span class="muted">/ ${esc(money(b, false))}</span>` : esc(money(v, false));
  const sub = b ? `<div class="small ${lvl === "over" ? "up" : "muted"}" style="margin-top:3px">${esc(lvl === "over" ? t("budgetOverBy", { v: money(v - b) }) : t("budgetLeft", { v: money(b - v) }))}</div>` : "";
  return `<div class="bar"><div class="lab"><span><i class="dot" style="background:${catColor(k)}"></i>${esc(catName(k))}</span><span class="num">${right}</span></div><div class="track"><div class="fill" style="width:${Math.max(v > 0 ? 2 : 0, width)}%;background:${color}"></div></div>${sub}</div>`;
}
function budgetAlerts(spent, bud) {
  const rows = [];
  for (const k of Object.keys(bud)) {
    const v = spent[k] || 0, b = bud[k], lvl = budgetLevel(v, b);
    if (lvl === "over") rows.push(["bad", t("budgetAlertOver", { c: catName(k), v: money(v - b) })]);
    else if (lvl === "near") rows.push(["warn", t("budgetAlertNear", { c: catName(k), p: Math.round(v / b * 100) })]);
  }
  return rows.map(([c, txt]) => `<div class="note ${c}" role="status">${esc(txt)}</div>`).join("");
}
function listView() {
  const N = names();
  const rs = inMonth(S.month).slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || String(b.created_at).localeCompare(String(a.created_at)));
  const ss = S.settles.filter(s => (s.date || "").startsWith(S.month));
  const items = rs.map(r => {
    const s = sums(r), P = r.paid_by === 1 ? 1 : 0; const parts = {};
    for (const l of r.lines || []) { const a = num(l.amount); if (a <= 0) continue; const k = validCat(l.cat); parts[k] = (parts[k] || 0) + a; }
    const tot = Object.values(parts).reduce((a, c) => a + c, 0) || 1;
    return `<button class="ritem" data-act="open" data-id="${esc(r.id)}"><div class="t"><b>${esc(r.store || t("receiptDefault"))}</b><span class="num">${esc(money(s.tot))}</span></div>
    <div class="m"><span>${esc(fmtDate(r.date))} · ${esc(t("lines", { n: (r.lines || []).length }))}</span><span class="pill p${P}">${esc(t("paidBy", { a: N[P] }))}</span></div>
    ${r.original_currency && r.original_currency!=="CHF" ? `<div class="small muted">Originale: ${esc(r.original_currency)} ${esc(num(r.original_total).toFixed(2))} · cambio ${esc(r.fx_rate)}</div>` : ""}
    <div class="strip">${Object.entries(parts).sort((a, c) => c[1] - a[1]).map(([k, v]) => `<span style="width:${v / tot * 100}%;background:${catColor(k)}"></span>`).join("")}</div></button>`;
  }).join("");
  const pay = ss.length ? `<div class="card"><h3>${esc(t("payments"))}</h3>${ss.map(s => `<div class="kv"><span>${esc(fmtDate(s.date))} · ${esc(N[s.from_slot])} → ${esc(N[1 - s.from_slot])}</span><span style="display:flex;gap:8px;align-items:center"><span class="num">${esc(money(s.amount))}</span><button class="btn small" style="padding:4px 9px" data-act="delsettle" data-id="${esc(s.id)}" aria-label="${esc(t("delPaymentAria"))}">✕</button></span></div>`).join("")}</div>` : "";
  return `<div class="stack">${rs.length ? `<div class="rlist">${items}</div>` : `<div class="card empty"><b>${esc(t("emptyList"))}</b>${esc(t("emptyListHint"))}</div>`}${pay}</div>`;
}
function analysisView() {
  const months = []; for (let i = 5; i >= 0; i--) months.push(shiftMonth(S.month, -i));
  const vals = months.map(m => monthStats(m).shared); const max = Math.max(1, ...vals);
  const W = 320, H = 150, pad = 22, bw = 34, gap = (W - pad * 2 - bw * 6) / 5;
  const bars = months.map((m, i) => {
    const h = (vals[i] / max) * (H - 50), x = pad + i * (bw + gap), y = H - 22 - h, curM = i === 5;
    return `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(h, 1)}" rx="5" fill="${curM ? "var(--accent)" : "color-mix(in srgb,var(--accent) 30%,var(--bg))"}"/>
    <text class="v" x="${x + bw / 2}" y="${y - 6}" text-anchor="middle">${vals[i] ? Math.round(vals[i]) : ""}</text>
    <text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(monthName(m, true))}</text>`;
  }).join("");
  const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t("last6", { c: cur() }))}"><line x1="${pad - 6}" x2="${W - pad + 6}" y1="${H - 22}" y2="${H - 22}" stroke="var(--line)"/>${bars}</svg>`;
  const c = monthStats(S.month), p = monthStats(shiftMonth(S.month, -1));
  const keys = CAT_KEYS.filter(k => c.cat[k] || p.cat[k]).sort((a, b) => (c.cat[b] || 0) - (c.cat[a] || 0));
  const delta = d => `<td class="r ${d > 0.004 ? "up" : d < -0.004 ? "down" : "muted"}">${Math.abs(d) < 0.005 ? "=" : (d > 0 ? "+" : "") + esc(money(d, false))}</td>`;
  const rows = keys.map(k => { const a = c.cat[k] || 0, b = p.cat[k] || 0; const pct = c.shared ? Math.round(a / c.shared * 100) : 0;
    return `<tr><td><span style="display:flex;gap:8px;align-items:center"><i class="dot" style="background:${catColor(k)}"></i>${esc(catName(k))}</span></td><td class="r">${esc(money(a, false))}</td><td class="r muted">${pct}%</td>${delta(a - b)}</tr>`; }).join("");
  const items = {}, shops = {};
  for (const r of c.rs) {
    const sh = (r.store || t("receiptDefault")).trim(); shops[sh] = (shops[sh] || 0) + sums(r).shared;
    for (const l of r.lines || []) { if (l.who === 0 || l.who === 1) continue; const a = num(l.amount); if (a <= 0) continue; const k = (l.name || l.orig || "?").trim(); items[k] = (items[k] || 0) + a; }
  }
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const shopRows = Object.entries(shops).sort((a, b) => b[1] - a[1]);
  const kv = arr => arr.length ? arr.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span class="num">${esc(money(v, false))}</span></div>`).join("") : `<div class="muted">${esc(t("noData"))}</div>`;
  const used = vals.filter(v => v > 0).length;
  return `<div class="stack">
  ${financeCharts()}
  <div class="card"><h3>${esc(t("last6", { c: cur() }))}</h3>${chart}<div class="small muted">${esc(t("avg", { v: money(vals.reduce((a, b) => a + b, 0) / Math.max(1, used)) }))}</div></div>
  <div class="card"><h3>${esc(t("catCompare", { m: monthName(S.month) }))}</h3>${rows ? `<table class="cmp">${rows}<tr><td><b>${esc(t("total"))}</b></td><td class="r"><b>${esc(money(c.shared, false))}</b></td><td></td>${delta(c.shared - p.shared)}</tr></table>` : `<div class="muted">${esc(t("noData"))}</div>`}</div>
  <div class="card"><h3>${esc(t("topProducts"))}</h3>${kv(top)}</div>
  <div class="card"><h3>${esc(t("byStore"))}</h3>${kv(shopRows)}</div>
  <div class="card"><h3>${esc(t("priceT"))}</h3><div class="small muted" style="margin-bottom:10px">${esc(t("priceText"))}</div>
  <input class="t" id="priceSearch" type="search" placeholder="${esc(t("priceSearch"))}" aria-label="${esc(t("priceSearch"))}" value="${esc(S.priceQuery || "")}" autocomplete="off">
  <div class="rlist" id="priceList" style="margin-top:10px">${priceRows(priceHistory(), S.priceQuery)}</div></div></div>`;
}
function priceHistory() {
  const map = new Map();
  for (const r of S.receipts) for (const l of r.lines || []) {
    const a = num(l.amount); const key = normKey(l.name || l.orig); if (!(a > 0) || !key || l.adjustment || Object.values(window.I18N).some(d=>[d.diffName,d.discountName].some(n=>normKey(n)===key))) continue;
    const q = num(l.qty) > 0 ? num(l.qty) : 1, unit = l.unit === "kg" || l.unit === "l" ? l.unit : "pz";
    const k = shopKey(l.name || l.orig, unit);
    if (!map.has(k)) map.set(k, { key: k, name: (l.name || l.orig).trim(), unit, buys: [] });
    map.get(k).buys.push({ date: r.date, store: (r.store || "").trim(), price: a / q, qty: q, created: r.created_at });
  }
  const out = [];
  for (const p of map.values()) {
    // Include anche articoli comprati una sola volta nel catalogo.
    p.buys.sort((a, b) => (a.date || "").localeCompare(b.date || "") || String(a.created).localeCompare(String(b.created)));
    const prices = p.buys.map(b => b.price);
    p.first = prices[0]; p.last = prices[prices.length - 1]; p.min = Math.min(...prices); p.max = Math.max(...prices);
    p.avg = prices.reduce((a, b) => a + b, 0) / prices.length; p.change = p.first ? (p.last - p.first) / p.first : 0;
    const stores = latestStorePrices(p).map(b => [b.store, b.price]);
    p.stores = stores; p.cheapest = stores.length > 1 && stores[0][1] < stores[stores.length - 1][1] - 0.004 ? stores[0][0] : null;
    out.push(p);
  }
  return out.sort((a, b) => b.buys.length - a.buys.length || a.name.localeCompare(b.name));
}
function unitSuffix(u) { return u === "kg" || u === "l" ? "/" + u : ""; }
function priceRows(list, query) {
  const q = normKey(query || "");
  const rows = list.filter(p => !q || normKey(p.name).includes(q)).slice(0, q ? 40 : 12);
  if (!list.length) return `<div class="muted small">${esc(t("priceNone"))}</div>`;
  if (!rows.length) return `<div class="muted small">${esc(t("priceNoMatch"))}</div>`;
  return rows.map(p => {
    const ch = p.change, cls = ch > 0.005 ? "up" : ch < -0.005 ? "down" : "muted";
    const chTxt = Math.abs(ch) < 0.005 ? "=" : (ch > 0 ? "+" : "−") + Math.round(Math.abs(ch) * 100) + "%";
    return `<button class="ritem" data-act="price" data-k="${esc(p.key)}" style="padding:10px 12px"><div class="t"><b>${esc(p.name)}</b><span class="num">${esc(money(p.last))}${esc(unitSuffix(p.unit))} <span class="${cls}">${esc(chTxt)}</span></span></div>
    <div class="m"><span>${esc(t("priceTimes", { n: p.buys.length }))}</span><span>${p.cheapest ? esc(t("priceCheapest", { s: p.cheapest })) : ""}</span></div></button>`;
  }).join("");
}
function openPrice(key) {
  const p = priceHistory().find(x => x.key === key); if (!p) return;
  const W = 320, H = 120, pad = 26, n = p.buys.length;
  const lo = p.min * 0.95, hi = p.max * 1.05 || 1, span = hi - lo || 1;
  const pts = p.buys.map((b, i) => [pad + (n === 1 ? 0 : i * (W - pad * 2) / (n - 1)), H - 22 - (b.price - lo) / span * (H - 44)]);
  const path = pts.map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" ");
  const area = path + ` L${pts[n - 1][0].toFixed(1)} ${H - 22} L${pts[0][0].toFixed(1)} ${H - 22} Z`;
  const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t("priceT"))}">
  <line x1="${pad}" x2="${W - pad}" y1="${H - 22}" y2="${H - 22}" stroke="var(--line)"/>
  <path d="${area}" fill="color-mix(in srgb,var(--accent) 14%,transparent)"/><path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>
  ${pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${i === n - 1 ? 4 : 2.5}" fill="var(--accent)"/>`).join("")}
  <text class="v" x="${pts[n - 1][0]}" y="${pts[n - 1][1] - 8}" text-anchor="end">${esc(money(p.last, false))}</text>
  <text x="${pad}" y="${H - 6}">${esc(fmtDate(p.buys[0].date))}</text><text x="${W - pad}" y="${H - 6}" text-anchor="end">${esc(fmtDate(p.buys[n - 1].date))}</text></svg>`;
  const u = unitSuffix(p.unit);
  const l = layer(`<div class="backdrop" data-close="1"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="prT" style="max-height:88vh;overflow-y:auto">
  <h2 id="prT">${esc(p.name)}</h2>${chart}
  <div class="split2" style="grid-template-columns:1fr 1fr 1fr">${[["priceMin", p.min], ["priceAvg", p.avg], ["priceMax", p.max]].map(([k, v]) => `<div class="mini"><div class="l">${esc(t(k))}</div><div class="v">${esc(money(v, false))}${esc(u)}</div></div>`).join("")}</div>
  ${p.stores.length ? `<div><h3 class="small muted" style="margin:4px 0">${esc(t("priceByStore"))}</h3>${p.stores.map(([st, v], i) => `<div class="kv"><span>${esc(st)}${i === 0 ? ` <span class="pill" style="background:color-mix(in srgb,var(--ok) 18%,transparent);color:var(--ok)">${esc(t("priceBest"))}</span>` : ""}</span><span class="num">${esc(money(v, false))}${esc(u)}</span></div>`).join("")}</div>` : ""}
  <div><h3 class="small muted" style="margin:4px 0">${esc(t("priceBuys"))}</h3>${p.buys.slice().reverse().map(b => `<div class="kv"><span>${esc(fmtDate(b.date))} · ${esc(b.store)}</span><span class="num">${esc(money(b.price, false))}${esc(u)}</span></div>`).join("")}</div>
  <button class="btn" data-close="1">${esc(t("close"))}</button></div></div>`);
  backdropClose(l);
}
function settingsView() {
  const N = names(), other = 1 - S.member.slot;
  return `<div class="stack">
  <div class="card"><h3>${esc(t("language"))}</h3><div class="seg seg3" role="group">${Object.entries(window.LANGS).map(([k, n]) => `<button data-act="lang" data-l="${k}" aria-pressed="${S.lang === k}">${esc(n)}</button>`).join("")}</div></div>
  <div class="card"><h3>${esc(t("names"))}</h3><div class="stack">
  <label class="f" for="sn0">${esc(t("person1"))}<input class="t" id="sn0" value="${esc(N[0])}" maxlength="24"></label>
  <label class="f" for="sn1">${esc(t("person2"))}<input class="t" id="sn1" value="${esc(N[1])}" maxlength="24"></label>
  <button class="btn" data-act="savenames">${esc(t("saveNames"))}</button></div></div>
  <div class="card"><h3>${esc(t("currency"))}</h3><div class="pill">CHF · Franco svizzero</div><p class="small muted">Valuta della casa fissa. Puoi scegliere la valuta originale nello scontrino.</p></div>
  <div class="card"><h3>${esc(t("splitT"))}</h3><div class="small muted" style="margin-bottom:10px">${esc(t("splitText"))}</div>
  <div class="seg seg3" role="group">${[50, 60, 70].map(p => `<button data-act="splitpreset" data-p="${p}" aria-pressed="${houseShare0() === p}">${p}/${100 - p}</button>`).join("")}</div>
  <label class="f" for="splitPct" style="margin-top:10px">${esc(t("splitPctOf", { a: N[0] }))}<input class="t num" id="splitPct" inputmode="decimal" value="${houseShare0()}"></label>
  <div class="small muted" id="splitPreview" style="margin-top:6px">${esc(t("splitLabel", { a: N[0], pa: houseShare0(), b: N[1], pb: Math.round((100 - houseShare0()) * 10) / 10 }))}</div>
  <button class="btn" style="margin-top:10px" data-act="savesplit">${esc(t("saveSplit"))}</button></div>
  <div class="card"><h3>${esc(t("budgetsT"))}</h3><div class="small muted" style="margin-bottom:10px">${esc(t("budgetsText", { c: cur() }))}</div>
  <div class="stack">${CAT_KEYS.map(k => `<label class="f" for="bud-${k}" style="flex-direction:row;align-items:center;justify-content:space-between;gap:10px"><span style="display:flex;gap:8px;align-items:center;color:var(--ink);font-weight:500"><i class="dot" style="background:${catColor(k)}"></i>${esc(catName(k))}</span><input class="t num" id="bud-${k}" data-bud="${k}" inputmode="decimal" placeholder="${esc(t("noLimit"))}" value="${budgets()[k] ? budgets()[k].toFixed(0) : ""}" style="max-width:130px;text-align:right"></label>`).join("")}</div>
  <button class="btn" style="margin-top:12px" data-act="savebudgets">${esc(t("saveBudgets"))}</button></div>
  <div class="card"><h3>${esc(t("invite"))}</h3>${S.partnerJoined ? `<div class="small">${esc(t("partnerJoined", { b: N[other] }))}</div>` : `<div class="small" style="margin-bottom:10px">${esc(t("inviteText"))}</div><div class="code">${esc(S.house.invite_code)}</div><button class="btn" style="margin-top:10px" data-act="shareInvite">${esc(t("shareInvite"))}</button>`}</div>
  <div class="card"><h3>${esc(t("installApp"))}</h3>${isStandalone() ? `<div class="small">${esc(t("installed"))}</div>` : `<button class="btn" data-act="install">${esc(t("installApp"))}</button>`}</div>
  <div class="card"><h3>${esc(t("export"))}</h3><div class="small muted" style="margin-bottom:10px">${esc(t("exportText", { m: monthName(S.month) }))}</div><button class="btn" data-act="csv">${esc(t("exportBtn"))}</button></div>
  <div class="card"><h3>${esc(t("categoriesT"))}</h3>${CAT_KEYS.map(k => `<div class="kv"><span style="display:flex;gap:8px;align-items:center"><i class="dot" style="background:${catColor(k)}"></i>${esc(catName(k))}</span><span class="small muted" style="text-align:right;max-width:55%">${esc(catDesc(k))}</span></div>`).join("")}
  <div class="small muted" style="margin-top:8px">${esc(t("learnedN", { n: S.rules.length }))}</div></div>
  <div class="card"><h3>${esc(t("account"))}</h3><div class="small muted" style="margin-bottom:10px">${esc(t("signedAs", { e: S.user.email || "" }))}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="logout">${esc(t("logout"))}</button><button class="btn danger" data-act="leave">${esc(t("leave"))}</button></div></div></div>`;
}

/* ================= eventi ================= */
function onClick(ev) {
  const el = ev.target.closest("[data-act]"); if (!el) return; const a = el.dataset.act;
  if (a === "tab" && document.activeElement) document.activeElement.blur();
  if (a.startsWith("shop")) { shoppingAction(el,a); return; }
  if (a === "tab") { S.tab = el.dataset.tab; window.scrollTo(0, 0); render(); }
  else if (a === "mprev") { S.month = shiftMonth(S.month, -1); render(); }
  else if (a === "mnext") { S.month = shiftMonth(S.month, 1); render(); }
  else if (a === "new") openNewSheet();
  else if (a === "open") { const r = S.receipts.find(x => x.id === el.dataset.id); if (r) openEditor(JSON.parse(JSON.stringify(r)), false); }
  else if (a === "settle") openSettle();
  else if (a === "delsettle") confirmDialog(t("delPaymentQ"), t("delPaymentT"), t("delete"), async () => {
    const { error } = await sb.from("settlements").delete().eq("id", el.dataset.id);
    if (error) toast(t("saveErr", { msg: error.message })); else { S.settles = S.settles.filter(s => s.id !== el.dataset.id); render(); toast(t("paymentDeleted")); }
  });
  else if (a === "lang") setLang(el.dataset.l);
  else if (a === "savenames") saveNames();
  else if (a === "savebudgets") saveBudgets();
  else if (a === "price") openPrice(el.dataset.k);
  else if (a === "splitpreset") { $("splitPct").value = el.dataset.p; previewSplit(); saveSplit(); }
  else if (a === "savesplit") saveSplit();
  else if (a === "shareInvite") shareInvite();
  else if (a === "install") maybeShowInstall(true);
  else if (a === "csv") downloadCsv();
  else if (a === "logout") sb.auth.signOut();
  else if (a === "leave") confirmDialog(t("leaveQ"), t("leaveT"), t("leave"), async () => {
    const { error } = await sb.rpc("leave_household"); if (error) { toast(t("saveErr", { msg: error.message })); return; }
    S.member = null; S.house = null; S.receipts = []; S.settles = []; afterAuth();
  });
}
document.addEventListener("input", ev => {
  if (!ev.target) return;
  if (ev.target.id === "splitPct") previewSplit();
  if (ev.target.id === "shopSearch") { S.shopQuery=ev.target.value; $("shopCatalog").innerHTML=shopCatalogRows(priceHistory().filter(p=>normKey(p.name).includes(normKey(S.shopQuery)))); }
  if (ev.target.id === "priceSearch") { S.priceQuery = ev.target.value; $("priceList").innerHTML = priceRows(priceHistory(), S.priceQuery); }
});
async function onChange(ev) {}
async function saveNames() {
  const n0 = $("sn0").value.trim(), n1 = $("sn1").value.trim(); if (!n0 || !n1) { toast(t("needNames")); return; }
  document.activeElement && document.activeElement.blur();
  const { error } = await sb.from("households").update({ names: [n0.slice(0, 24), n1.slice(0, 24)] }).eq("id", S.house.id);
  if (error) toast(t("saveErr", { msg: error.message })); else { S.house.names = [n0, n1]; render(); toast(t("namesSaved")); }
}
function previewSplit() {
  const N = names(), v = num($("splitPct").value), ok = $("splitPct").value.trim() !== "" && v >= 0 && v <= 100;
  $("splitPreview").textContent = ok ? t("splitLabel", { a: N[0], pa: Math.round(v * 10) / 10, b: N[1], pb: Math.round((100 - v) * 10) / 10 }) : t("splitBad");
}
async function saveSplit() {
  const raw = $("splitPct").value, v = num(raw);
  if (raw.trim() === "" || v < 0 || v > 100) { toast(t("splitBad")); return; }
  document.activeElement && document.activeElement.blur();
  const { error } = await sb.from("households").update({ share0: r2(v) }).eq("id", S.house.id);
  if (error) toast(t("saveErr", { msg: error.message })); else { S.house.share0 = r2(v); render(); toast(t("splitSaved")); }
}
async function saveBudgets() {
  const b = {}; document.querySelectorAll("[data-bud]").forEach(el => { const v = r2(num(el.value)); if (v > 0) b[el.dataset.bud] = v; });
  document.activeElement && document.activeElement.blur();
  const { error } = await sb.from("households").update({ budgets: b }).eq("id", S.house.id);
  if (error) toast(t("saveErr", { msg: error.message })); else { S.house.budgets = b; render(); toast(t("budgetsSaved")); }
}
async function shareInvite() {
  const url = location.origin + location.pathname, code = S.house.invite_code;
  const text = t("inviteMsg", { url, code });
  try { if (navigator.share) { await navigator.share({ title: t("app"), text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast(t("copied")); } catch { toast(code); }
}
function downloadCsv() {
  const N = names(); const rows = [["date", "store", "paid_by", "line", "amount", "currency", "category", "whose"]];
  for (const r of inMonth(S.month)) for (const l of r.lines || [])
    rows.push([r.date, r.store, N[r.paid_by === 1 ? 1 : 0], l.name || l.orig, num(l.amount).toFixed(2), cur(), catName(l.cat), l.who === 0 || l.who === 1 ? N[l.who] : t("shared")]);
  const csv = "﻿" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = `spesa-${S.month}.csv`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ================= finestre ================= */
function layer(html) { const l = $("layer"); l.innerHTML = html; return l; }
function closeLayer() { $("layer").innerHTML = ""; if (S.pending) render(); }
function backdropClose(l) { const b = l.querySelector(".backdrop"); if (b) b.onclick = e => { if (e.target.dataset.close) closeLayer(); }; }
function confirmDialog(title, text, okLabel, onOk) {
  const l = layer(`<div class="backdrop" data-close="1"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cdT"><h2 id="cdT">${esc(title)}</h2><div class="muted">${esc(text)}</div>
  <div class="split2"><button class="btn" data-close="1">${esc(t("cancel"))}</button><button class="btn danger" id="cdOk">${esc(okLabel)}</button></div></div></div>`);
  backdropClose(l); $("cdOk").onclick = () => { closeLayer(); onOk(); };
}
function openNewSheet() {
  const l = layer(`<div class="backdrop" data-close="1"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="nsT"><h2 id="nsT">${esc(t("newTitle"))}</h2>
  <label class="choice">${ICON.cam}<span><b>${esc(t("takePhoto"))}</b><small>${esc(t("takePhotoS"))}</small></span><input class="pick" id="camIn" type="file" accept="image/*" capture="environment" aria-label="${esc(t("takePhoto"))}"></label>
  <label class="choice">${ICON.img}<span><b>${esc(t("gallery"))}</b><small>${esc(t("galleryS"))}</small></span><input class="pick" id="galIn" type="file" accept="image/*" multiple aria-label="${esc(t("gallery"))}"></label>
  <button class="choice" id="nsMan">${ICON.pen}<span><b>${esc(t("manual"))}</b><small>${esc(t("manualS"))}</small></span></button>
  <button class="btn" data-close="1">${esc(t("cancel"))}</button></div></div>`);
  backdropClose(l);
  const onPick = e => { const f = [...(e.target.files || [])]; if (f.length) { closeLayer(); scan(f); } };
  $("camIn").onchange = onPick; $("galIn").onchange = onPick;
  $("nsMan").onclick = () => { closeLayer(); openEditor(blankReceipt(), true); };
}
function openSettle() {
  const b = balance(); if (Math.abs(b) < 0.025) return;
  const deb = b > 0 ? 1 : 0, cre = 1 - deb, N = names();
  const suggested = cur() === "CHF" ? r05(Math.abs(b)) : r2(Math.abs(b));
  const l = layer(`<div class="backdrop" data-close="1"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="stT"><h2 id="stT">${esc(t("settleTitle", { a: N[deb], b: N[cre] }))}</h2>
  <div class="muted small">${esc(t("settleText"))}</div>
  <div class="fields"><label class="f" for="stA">${esc(t("amount", { c: cur() }))}<input class="t num" id="stA" inputmode="decimal" value="${suggested.toFixed(2)}"></label>
  <label class="f" for="stD">${esc(t("date"))}<input class="t" id="stD" type="date" value="${today()}"></label></div>
  <div class="split2"><button class="btn" data-close="1">${esc(t("cancel"))}</button><button class="btn primary" id="stOk">${esc(t("settleSave"))}</button></div></div></div>`);
  backdropClose(l);
  $("stOk").onclick = async () => {
    const amt = num($("stA").value); if (!(amt > 0)) { toast(t("needAmount")); return; }
    $("stOk").disabled = true;
    const { data, error } = await sb.from("settlements").insert({ household_id: S.house.id, from_slot: deb, amount: r2(amt), date: $("stD").value || today() }).select().single();
    if (error) { $("stOk").disabled = false; toast(t("saveErr", { msg: error.message })); return; }
    S.settles.push({ ...data, amount: num(data.amount) }); closeLayer(); render(); toast(t("settleDone"));
  };
}

/* ================= lettura scontrino ================= */
async function toJpeg(file, m) {
  const draw = (src, w, h) => { const s = Math.min(1, m / Math.max(w, h)); const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, "image/jpeg", 0.85)); };
  try { let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { bmp = await createImageBitmap(file); }
    const b = await draw(bmp, bmp.width, bmp.height); if (b && b.size > 1000) return b; } catch { /* prova il metodo successivo */ }
  try { const url = URL.createObjectURL(file); const img = new Image(); await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
    const b = await draw(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(url); if (b && b.size > 1000) return b; } catch { /* usa il file originale */ }
  return file;
}
function toBase64(blob) { return new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(blob); }); }
function salvage(text) {
  if (!text) return null;
  let s = String(text).replace(/```(?:json)?/gi, ""); const i = s.indexOf("{"); if (i < 0) return null; s = s.slice(i);
  const tryParse = x => { try { return JSON.parse(x.replace(/,\s*([}\]])/g, "$1")); } catch { return null; } };
  const v = tryParse(s.slice(0, s.lastIndexOf("}") + 1)); if (v) return v;
  const k = s.lastIndexOf("},"); if (k < 0) return null; return tryParse(s.slice(0, k + 1) + "]}");
}
async function scan(files) {
  const list = files.slice(0, MAX_PHOTOS); if (files.length > MAX_PHOTOS) toast(t("onlyFirst", { n: MAX_PHOTOS }));
  layer(`<div class="scan" role="status"><div class="paper" aria-hidden="true"></div><b>${esc(t("preparing"))}</b></div>`);
  const blobs = await Promise.all(list.map(f => toJpeg(f, 1800)));
  runScan(blobs, list, 1);
}
async function runScan(blobs, originals, attempt) {
  const urls = blobs.map(b => URL.createObjectURL(b));
  let cancelled = false;
  layer(`<div class="scan" role="status" aria-live="polite"><div class="thumbs">${urls.map(u => `<img src="${u}" alt="${esc(t("photoAlt"))}">`).join("")}</div>
  <div class="paper" aria-hidden="true"></div><div><b style="font-family:var(--display);font-size:20px">${esc(t("reading"))}</b><div class="muted small">${esc(t("readingS"))}</div></div>
  <button class="btn" id="scanStop">${esc(t("cancel"))}</button></div>`);
  $("scanStop").onclick = () => { cancelled = true; closeLayer(); };
  const done = () => urls.forEach(u => URL.revokeObjectURL(u));
  let res = null, code = null, detail = "";
  try {
    const images = await Promise.all(blobs.map(async b => ({ mime: b.type && /^image\/(jpeg|png|webp)$/.test(b.type) ? b.type : "image/jpeg", data: await toBase64(b) })));
    const { data, error } = await sb.functions.invoke("scan-receipt", { body: { images, lang: S.lang, currency: cur(), rules: S.rules.slice(-150) } });
    if (error) {
      let body = null; try { body = error.context && typeof error.context.json === "function" ? await error.context.json() : null; } catch { /* corpo non JSON */ }
      code = (body && body.error) || (error.name === "FunctionsFetchError" ? "network" : "http"); detail = (body && body.detail) || error.message || "";
    } else { res = salvage(data && data.text); if (!res) { code = "invalid_json"; detail = String(data && data.text || "").slice(0, 160); } }
  } catch (e) { code = "network"; detail = errMsg(e); }
  done();
  if (cancelled) return;
  if (res && res.error) { scanError(t("errNotReceipt"), String(res.error), "", blobs, originals, attempt); return; }
  if (res && Array.isArray(res.lines) && res.lines.length) { closeLayer(); openEditor(fromAI(res), true); return; }
  if (res && !code) { scanError(t("errTitle"), t("errNoLines"), "", blobs, originals, attempt); return; }
  if (code === "images_too_large" && attempt === 1 && originals) { const small = await Promise.all(originals.map(f => toJpeg(f, 1200))); runScan(small, null, 2); return; }
  const text = { unauthorized: t("errAuth"), missing_ai_key: t("errKey"), ai_error: t("errAI"), images_too_large: t("errBig"), network: t("errNet") }[code] || t("errGeneric");
  scanError(t("errTitle"), text, `${code}${detail ? ": " + detail : ""}`, blobs, originals, attempt);
}
function scanError(title, text, detail, blobs, originals, attempt) {
  layer(`<div class="backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="seT"><h2 id="seT">${esc(title)}</h2><div>${esc(text)}</div>
  ${detail ? `<div class="small muted num" style="overflow-wrap:anywhere">${esc(t("detail"))}: ${esc(detail.slice(0, 240))}</div>` : ""}
  <button class="btn primary" id="seRetry">${esc(t("retry"))}</button><button class="btn" id="seMan">${esc(t("manual"))}</button><button class="btn" id="seClose">${esc(t("close"))}</button></div></div>`);
  $("seRetry").onclick = () => runScan(blobs, originals, attempt + 1);
  $("seMan").onclick = () => { closeLayer(); openEditor(blankReceipt(), true); };
  $("seClose").onclick = () => closeLayer();
}
function fromAI(res) {
  const rules = new Map(S.rules);
  const lines = res.lines.map(x => {
    const orig = String(x.orig || "").slice(0, 80); let cat = validCat(x.cat); const learned = rules.get(normKey(orig)); if (learned && CAT_KEYS.includes(learned)) cat = learned;
    const qty = num(x.qty) > 0 ? Math.round(num(x.qty) * 1000) / 1000 : 1, unit = ["kg", "l"].includes(x.unit) ? x.unit : "pz";
    return { orig, name: String(x.name || orig).slice(0, 60), qty, unit, amount: r2(num(x.amount)), cat, ai: cat, who: "c" };
  }).filter(x => x.amount !== 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(res.date || "") && res.date <= today() ? res.date : today();
  return { store: String(res.store || "").slice(0, 40), date, total: r2(num(res.total)) || r2(lines.reduce((a, b) => a + b.amount, 0)), paid_by: S.member.slot, lines, original_currency: validCurrency(res.currency), fx_rate: validCurrency(res.currency) === "CHF" ? 1 : null };
}
function blankReceipt() { return { store: "", date: today(), total: 0, paid_by: S.member.slot, lines: [{ orig: "", name: "", amount: 0, cat: "alimentari", who: "c" }] }; }

/* ================= editor scontrino ================= */
function openEditor(r, isNew) {
  if (!isNew) { r.original_currency = r.original_currency || "CHF"; r.fx_rate = Number(r.fx_rate || 1); r.total = r.original_total == null ? num(r.total) : Number(r.original_total); r.lines = r.lines.map(x=>({...x,amount:x.original_amount==null?num(x.amount):Number(x.original_amount)})); }
  else if (r.original_currency === undefined) { r.original_currency="CHF"; r.fx_rate=1; }
  E = { r, isNew, confirmDel: false, customSplit: false }; renderEditor();
  if(isNew && r.original_currency && r.original_currency!=="CHF") fetchFx();
}
function renderEditor() {
  const r = E.r, N = names();
  const l = layer(`<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="edT"><div class="in">
  <div class="sheetbar"><button class="btn" id="edCancel">${esc(t("cancel"))}</button><b id="edT">${esc(t(E.isNew ? "checkTitle" : "editTitle"))}</b><button class="btn primary" id="edSave">${esc(t("save"))}</button></div>
  <div class="stack">
  <div class="card"><div class="fields">
   <label class="f full" for="edShop">${esc(t("store"))}<input class="t" id="edShop" value="${esc(r.store)}" placeholder="${esc(t("storePh"))}" maxlength="40"></label>
   <label class="f" for="edDate">${esc(t("date"))}<input class="t" id="edDate" type="date" value="${esc(r.date)}"></label>
   <label class="f" for="edTot">${esc(t("totalPaid", { c: r.original_currency || "?" }))}<input class="t num" id="edTot" inputmode="decimal" value="${num(r.total).toFixed(2)}"></label>
  </div>
  ${currencyFields(r)}
  <div style="margin-top:12px"><div class="small muted" style="font-weight:600;margin-bottom:6px">${esc(t("whoPaid"))}</div>
  <div class="seg">${[0, 1].map(i => `<button class="p${i}" data-ed="payer" data-i="${i}" aria-pressed="${r.paid_by === i}">${esc(N[i])}</button>`).join("")}</div></div>
  <div style="margin-top:12px">${splitPicker(r)}</div></div>
  <div class="small muted" id="edHelp" style="padding:0 4px">${esc(t("linesHelp", { c: t("commonShort"), split: pctLabel(receiptShare0(r)), ia: initial(0), ib: initial(1), a: N[0], b: N[1] }))}</div>
  <div class="stack" id="edLines">${r.lines.map((x, i) => lineHtml(x, i)).join("")}</div>
  <button class="btn" data-ed="add">${esc(t("addLine"))}</button>
  <div class="card" id="edSum"></div>
  ${E.isNew ? "" : (E.confirmDel ? `<div class="note bad">${esc(t("delReceiptQ"))}<div class="split2" style="margin-top:10px"><button class="btn" data-ed="nodel">${esc(t("no"))}</button><button class="btn danger" data-ed="dodel">${esc(t("yesDelete"))}</button></div></div>` : `<button class="btn danger" data-ed="del">${esc(t("delReceipt"))}</button>`)}
  </div></div></div>`);
  const ov = l.querySelector(".overlay"); ov.onclick = edClick; ov.oninput = edInput; ov.onchange = edInput;
  $("edCancel").onclick = () => { E = null; closeLayer(); };
  $("edSave").onclick = saveEditor;
  $("edFxFetch").onclick=fetchFx;
  updateSum();
}
const SPLIT_PRESETS = [50, 60, 40, 70, 30];
function splitPicker(r) {
  const N = names(), own = r.share0 !== null && r.share0 !== undefined;
  const v = own ? num(r.share0) : null, isPreset = own && SPLIT_PRESETS.includes(v), custom = own && !isPreset || E.customSplit;
  const lab = p0 => t("splitLabel", { a: N[0], pa: Math.round(p0 * 10) / 10, b: N[1], pb: Math.round((100 - p0) * 10) / 10 });
  return `<label class="f" for="edSplit">${esc(t("splitReceipt"))}<select class="t" id="edSplit">
  <option value="" ${!own && !E.customSplit ? "selected" : ""}>${esc(t("splitDefault", { s: lab(houseShare0()) }))}</option>
  ${SPLIT_PRESETS.map(p => `<option value="${p}" ${isPreset && v === p && !E.customSplit ? "selected" : ""}>${esc(lab(p))}</option>`).join("")}
  <option value="custom" ${custom ? "selected" : ""}>${esc(t("splitCustom"))}</option></select></label>
  ${custom ? `<label class="f" for="edSplitPct" style="margin-top:8px">${esc(t("splitPctOf", { a: N[0] }))}<input class="t num" id="edSplitPct" inputmode="decimal" value="${own ? v : houseShare0()}"></label>` : ""}`;
}
function qtyText(x) {
  const q = num(x.qty); if (!(q > 0) || (q === 1 && (x.unit || "pz") === "pz")) return "";
  const price = E && E.r ? `${E.r.original_currency || "?"} ${(num(x.amount)/q).toFixed(2)}` : money(num(x.amount)/q);
  return (x.unit === "kg" || x.unit === "l") ? `${q.toLocaleString(locale())} ${x.unit} × ${price}/${x.unit}` : `${q} × ${price}`;
}
function lineHtml(x, i) {
  const own = [["c", t("commonShort")], [0, initial(0)], [1, initial(1)]];
  return `<div class="line">
  <input class="t" data-f="name" data-i="${i}" value="${esc(x.name)}" placeholder="${esc(t("product"))}" aria-label="${esc(t("product"))} ${i + 1}">
  <input class="t amt" data-f="amount" data-i="${i}" inputmode="decimal" value="${x.amount ? num(x.amount).toFixed(2) : ""}" placeholder="0.00" aria-label="${esc(t("amountAria"))} ${i + 1}">
  <button class="x" data-ed="rm" data-i="${i}" aria-label="${esc(t("removeLine"))} ${i + 1}">×</button>
  ${(x.orig && x.orig !== x.name) || qtyText(x) ? `<div class="orig">${esc([x.orig !== x.name ? x.orig : "", qtyText(x)].filter(Boolean).join(" · "))}</div>` : ""}
  <div class="row2 quantity"><label class="f">Quantità<input class="t" data-f="qty" data-i="${i}" type="number" min="0.001" step="0.001" value="${num(x.qty)||1}"></label><label class="f">Unità<select class="t" data-f="unit" data-i="${i}">${["pz","kg","l"].map(u=>`<option ${u===(x.unit||"pz")?"selected":""}>${u}</option>`).join("")}</select></label></div>
  <div class="row2"><select class="t" data-f="cat" data-i="${i}" aria-label="${esc(t("catAria"))} ${i + 1}" style="border-left:5px solid ${catColor(x.cat)}">${CAT_KEYS.map(k => `<option value="${k}" ${k === x.cat ? "selected" : ""}>${esc(catName(k))}</option>`).join("")}</select>
  <div class="own" role="group" aria-label="${esc(t("ownerGroup"))}">${own.map(([v, lab]) => `<button class="${v === "c" ? "" : "p" + v}" data-ed="own" data-i="${i}" data-v="${v}" aria-pressed="${x.who === v}">${esc(lab)}</button>`).join("")}</div></div></div>`;
}
function edInput(ev) {
  const el = ev.target, r = E.r;
  if (handleFxInput(el,ev)) return;
  if (el.id === "edShop") r.store = el.value;
  else if (el.id === "edDate") r.date = el.value;
  else if (el.id === "edTot") r.total = num(el.value);
  else if (el.id === "edSplit") {
    if (ev.type !== "change") return;
    if (el.value === "custom") { E.customSplit = true; if (r.share0 === null || r.share0 === undefined) r.share0 = houseShare0(); }
    else { E.customSplit = false; r.share0 = el.value === "" ? null : num(el.value); }
    renderKeep(); return;
  }
  else if (el.id === "edSplitPct") { const v = num(el.value); if (el.value.trim() !== "" && v >= 0 && v <= 100) r.share0 = v; }
  else if (el.dataset.f) {
    const x = r.lines[+el.dataset.i]; if (!x) return;
    if (el.dataset.f === "name") x.name = el.value;
    else if (el.dataset.f === "amount") x.amount = num(el.value);
    else if (el.dataset.f === "qty") x.qty = num(el.value);
    else if (el.dataset.f === "unit") x.unit = el.value;
    else if (el.dataset.f === "cat") { x.cat = el.value; el.style.borderLeftColor = catColor(x.cat); }
  }
  updateSum();
}
function edClick(ev) {
  const b = ev.target.closest("[data-ed]"); if (!b) return; const r = E.r, a = b.dataset.ed;
  if (a === "payer") { r.paid_by = +b.dataset.i; renderKeep(); }
  else if (a === "own") { r.lines[+b.dataset.i].who = b.dataset.v === "c" ? "c" : +b.dataset.v; renderKeep(); }
  else if (a === "rm") { r.lines.splice(+b.dataset.i, 1); renderKeep(); }
  else if (a === "add") { r.lines.push({ orig: "", name: "", amount: 0, cat: "alimentari", who: "c" }); renderKeep(); const ins = document.querySelectorAll('#edLines input[data-f="name"]'); if (ins.length) ins[ins.length - 1].focus(); }
  else if (a === "fixdiff") { const d = r2(num(r.total) - sums(r).tot); r.lines.push({ orig: "", name: t(d < 0 ? "discountName" : "diffName"), adjustment:true, amount: d, cat: "altro", who: "c" }); renderKeep(); }
  else if (a === "del") { E.confirmDel = true; renderKeep(); }
  else if (a === "nodel") { E.confirmDel = false; renderKeep(); }
  else if (a === "dodel") deleteReceipt(r.id);
}
function renderKeep() { const ov = document.querySelector(".overlay"); const y = ov ? ov.scrollTop : 0; renderEditor(); const nv = document.querySelector(".overlay"); if (nv) nv.scrollTop = y; }
function updateSum() {
  const r = E.r, N = names(), converted=convertedReceipt(r), s = sums(converted), P = r.paid_by === 1 ? 1 : 0, O = 1 - P;
  const help = $("edHelp"); if (help) help.textContent = t("linesHelp", { c: t("commonShort"), split: pctLabel(receiptShare0(r)), ia: initial(0), ib: initial(1), a: N[0], b: N[1] });
  const diff = r2(num(converted.total) - s.tot), sourceDiff=r2(num(r.total)-sums(r).tot), owed = s.shared * shareOf(r, O) + s.p[O]; const el = $("edSum"); if (!el) return;
  const preview=$("fxPreview"); if(preview)preview.textContent=fxReady(r)?`Totale convertito: ${money(converted.total)}`:"";
  if(!fxReady(r)){el.innerHTML='<div class="note warn">Imposta valuta e cambio per vedere i totali in CHF.</div>';return;}
  el.innerHTML = `<div class="kv"><span>${esc(t("sumLines"))}</span><span class="num">${esc(money(s.tot))}</span></div>
  <div class="kv"><span>${esc(t("shared"))}</span><span class="num">${esc(money(s.shared))}</span></div>
  ${s.p[0] ? `<div class="kv"><span>${esc(t("onlyOf", { a: N[0] }))}</span><span class="num">${esc(money(s.p[0]))}</span></div>` : ""}
  ${s.p[1] ? `<div class="kv"><span>${esc(t("onlyOf", { a: N[1] }))}</span><span class="num">${esc(money(s.p[1]))}</span></div>` : ""}
  ${Math.abs(diff) >= 0.05 ? `<div class="note warn" style="margin-top:10px">${esc(t("diffWarn", { v: money(diff) }))}<button class="btn" style="margin-top:8px;display:block" data-ed="fixdiff" ${Math.abs(sourceDiff)<.005?"disabled":""}>${esc(t("addDiff"))}</button></div>` : ""}
  <div class="note" style="margin-top:10px">${esc(t("thisReceipt", { o: N[O], p: N[P], v: money(owed) }))}</div>`;
}
async function deleteReceipt(id) {
  const { error } = await sb.from("receipts").delete().eq("id", id);
  if (error) { toast(t("saveErr", { msg: error.message })); return; }
  S.receipts = S.receipts.filter(x => x.id !== id); E = null; closeLayer(); render(); toast(t("receiptDeleted"));
}
async function saveEditor() {
  const r = E.r;
  if(!fxReady(r)){toast("Imposta valuta e cambio prima di salvare.");return;}
  if(r.lines.some(x=>x.qty!=null&&!(num(x.qty)>0))){toast("Controlla le quantità.");return;}
  r.lines = r.lines.filter(x => (x.name || "").trim() || num(x.amount));
  if (!r.lines.length) { toast(t("needLine")); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) r.date = today();
  const converted=convertedReceipt(r);
  const row = {
    original_currency:r.original_currency,original_total:r2(num(r.total)),fx_rate:Number(Number(r.fx_rate).toFixed(8)),fx_date:r.fx_date||null,fx_source:r.fx_source||null,
    household_id: S.house.id, store: (r.store || "").trim() || t("receiptDefault"), date: r.date, total: converted.total, paid_by: r.paid_by === 1 ? 1 : 0, share0: r.share0 === null || r.share0 === undefined ? null : r2(num(r.share0)),
    lines: converted.lines.map(x => { const o = { orig: x.orig || "", name: (x.name || "").trim() || x.orig || t("item"), amount: r2(num(x.amount)), original_amount: x.original_amount, cat: validCat(x.cat), who: x.who === 0 || x.who === 1 ? x.who : "c" }; if(x.adjustment)o.adjustment=true; if (x.ai) o.ai = x.ai; if (num(x.qty) > 0 && (x.qty !== 1 || x.unit !== "pz")) { o.qty = num(x.qty); o.unit = x.unit || "pz"; } return o; }),
    updated_at: new Date().toISOString()
  };
  const btn = $("edSave"); btn.disabled = true;
  const q = r.id ? sb.from("receipts").update(row).eq("id", r.id).select().single() : sb.from("receipts").insert(row).select().single();
  const { data, error } = await q;
  if (error) { btn.disabled = false; toast(t("saveErr", { msg: error.message })); return; }
  const saved = { ...data, total: num(data.total), share0: data.share0 == null ? null : num(data.share0) };
  S.receipts = S.receipts.filter(x => x.id !== saved.id).concat(saved);
  // impara dalle correzioni di categoria
  const map = new Map(S.rules), upserts = [];
  for (const x of row.lines) {
    const key = normKey(x.orig || x.name); if (!key) continue;
    if ((x.ai && x.ai !== x.cat) || (map.has(key) && map.get(key) !== x.cat)) { map.set(key, x.cat); upserts.push({ household_id: S.house.id, key, cat: x.cat, updated_at: new Date().toISOString() }); }
  }
  if (upserts.length) { S.rules = [...map.entries()]; sb.from("category_rules").upsert(upserts).then(() => {}, () => {}); }
  S.month = row.date.slice(0, 7); E = null; closeLayer(); render(); toast(t("receiptSaved"));
}

/* ================= installazione (PWA) ================= */
function registerSW() { if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {})); }
function isStandalone() { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
function isAndroid() { return /android/i.test(navigator.userAgent); }
function setupInstall() {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; maybeShowInstall(false); });
  window.addEventListener("appinstalled", () => { deferredInstall = null; closeInstall(); });
  setTimeout(() => maybeShowInstall(false), 1500);
}
function maybeShowInstall(force) {
  if (isStandalone()) { if (force) toast(t("installed")); return; }
  if (!force) {
    if (installShown) return;
    const st = lsGet("install"); if (st === "never" || (typeof st === "number" && Date.now() < st)) return;
    if (!(deferredInstall || isIOS() || isAndroid())) return;   // sul computer non insistiamo
  }
  installShown = true;
  const how = deferredInstall ? "" : isIOS() ? `<div class="note small">${esc(t("instIOS")).replace("{share}", ICON.share)}<br>${esc(t("instIOSNote"))}</div>`
    : `<div class="note small">${esc(isAndroid() ? t("instAndroid") : t("instDesktop"))}</div>`;
  const l = $("install-layer");
  l.innerHTML = `<div class="backdrop"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="inT">
  <div class="inst-head"><img class="inst-icon" src="icons/icon-192.png" alt=""><h2 id="inT">${esc(t("instTitle"))}</h2></div>
  <div>${esc(t("instText"))}</div>${how}
  ${deferredInstall ? `<button class="btn primary wide" id="inGo">${esc(t("instBtn"))}</button>` : ""}
  <div class="split2"><button class="btn" id="inLater">${esc(t("later"))}</button><button class="btn" id="inNever">${esc(t("never"))}</button></div></div></div>`;
  if ($("inGo")) $("inGo").onclick = async () => { const p = deferredInstall; deferredInstall = null; closeInstall(); try { await p.prompt(); await p.userChoice; } catch { /* annullato */ } };
  $("inLater").onclick = () => { lsSet("install", Date.now() + 7 * 864e5); closeInstall(); };
  $("inNever").onclick = () => { lsSet("install", "never"); closeInstall(); };
}
function closeInstall() { $("install-layer").innerHTML = ""; }

start();
