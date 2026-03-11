/**
 * Partitioned Cookie Lab – Express server
 *
 * Endpoints
 * ──────────
 *  GET /set-cookie      Set a cookie (params: name, value, partitioned, samesite, domain)
 *  GET /clear-cookie    Clear a cookie (param: name)
 *  GET /echo-cookies    JSON – return cookies the browser sent with this request
 *  GET /probe-capture   Called via <img> from srcdoc iframe; stores received cookies in memory
 *  GET /probe-result    Returns the last stored probe-capture result (CORS, no creds)
 */

"use strict";
const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const app = express();
const SITE = process.env.SITE || "aaa";   // "aaa" or "bbb"

app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ── helpers ──────────────────────────────────────────────────────────────────

function corsHeaders(res, origin) {
    if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
    }
}

function cookieInfo(req) {
    return {
        host: req.headers.host,
        origin: req.headers.origin || null,
        referer: req.headers.referer || null,
        cookies: req.cookies,
        cookieHdr: req.headers.cookie || "",
        ts: new Date().toISOString(),
    };
}

function siteDomainFromHost(host) {
    const h = String(host || "").split(":")[0];
    const parts = h.split(".");
    if (parts.length < 2) return null;
    return `.${parts.slice(-2).join(".")}`;
}

// ── /set-cookie ───────────────────────────────────────────────────────────────
//  Query params:
//    name        – cookie name         (default: "partitioned_cookie")
//    value       – cookie value        (default: "lab_value")
//    partitioned – "0" to omit attr    (default: add Partitioned)
//    samesite    – None|Lax|Strict     (default: "None")
//    domain      – Domain attr value   (default: omit → host-only)
app.get("/set-cookie", (req, res) => {
    corsHeaders(res, req.headers.origin);

    const name = req.query.name || "partitioned_cookie";
    const value = req.query.value || "lab_value";
    const partitioned = req.query.partitioned !== "0";
    const samesite = req.query.samesite || "None";
    const domain = req.query.domain;

    let hdr = `${name}=${value}; Path=/; SameSite=${samesite}; Secure; HttpOnly`;
    if (domain) hdr += `; Domain=${domain}`;
    if (partitioned) hdr += `; Partitioned`;

    res.setHeader("Set-Cookie", hdr);
    res.json({
        ok: true,
        setCookieHeader: hdr,
        host: req.headers.host,
        origin: req.headers.origin || null,
        referer: req.headers.referer || null,
    });
});

// ── /clear-cookie ─────────────────────────────────────────────────────────────
app.get("/clear-cookie", (req, res) => {
    corsHeaders(res, req.headers.origin);
    const name = req.query.name || "partitioned_cookie";
    res.setHeader("Set-Cookie", `${name}=; Path=/; Max-Age=0; Secure; HttpOnly`);
    res.json({ ok: true, cleared: name });
});

// ── /clear-all-cookies ───────────────────────────────────────────────────────
//  Clears all cookies currently sent with this request for this host, and also
//  sends Domain-scoped clear variants for the site's eTLD+1.
app.get("/clear-all-cookies", (req, res) => {
    corsHeaders(res, req.headers.origin);
    const host = req.headers.host || "";
    const domain = siteDomainFromHost(host);
    const nowExpired = "Thu, 01 Jan 1970 00:00:00 GMT";
    const names = Object.keys(req.cookies || {});
    const forced = String(req.query.names || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    const allNames = [...new Set([...names, ...forced])];

    const headers = [];
    for (const name of allNames) {
        headers.push(`${name}=; Path=/; Max-Age=0; Expires=${nowExpired}; Secure; HttpOnly`);
        headers.push(`${name}=; Path=/; Max-Age=0; Expires=${nowExpired}; Secure; HttpOnly; Partitioned`);
        if (domain) {
            headers.push(`${name}=; Path=/; Domain=${domain}; Max-Age=0; Expires=${nowExpired}; Secure; HttpOnly`);
            headers.push(`${name}=; Path=/; Domain=${domain}; Max-Age=0; Expires=${nowExpired}; Secure; HttpOnly; Partitioned`);
        }
    }
    if (headers.length) {
        res.setHeader("Set-Cookie", headers);
    }

    res.json({
        ok: true,
        host,
        domain: domain || null,
        cleared: allNames,
        count: allNames.length,
    });
});

// ── /echo-cookies ─────────────────────────────────────────────────────────────
app.get("/echo-cookies", (req, res) => {
    corsHeaders(res, req.headers.origin);
    const info = cookieInfo(req);
    info.nonce = req.query.nonce || null;
    if (req.query.capture === "1") {
        probeCapture.result = info;
    }
    res.json(info);
});

// ── /frame-probe ──────────────────────────────────────────────────────────────
//  Loaded inside a URL-based iframe. Runs a fetch or img probe to a target host,
//  then postMessages the result to the parent.
//  Params: method=fetch|img, creds=include|omit|same-origin, nonce=string, target=host
app.get("/frame-probe", (req, res) => {
    const method = req.query.method || "fetch";
    const creds = req.query.creds || "include";
    const nonce = JSON.stringify(req.query.nonce || "0");
    const host = req.headers.host;
    const target = String(req.query.target || host).replace(/[^a-zA-Z0-9.-]/g, "");
    const targetBase = JSON.stringify(`https://${target}`);

    const script = method === "img" ? `
var img = new Image();
img.onload = img.onerror = function(ev) {
  window.parent.postMessage({
    type:"frame_probe_result", nonce:${nonce}, method:"img",
    jsOrigin: location.origin,
    cookieJs: (function(){ try{return document.cookie||"(empty)"}catch(e){return "BLOCKED:"+e.message} })()
  }, "*");
};
img.src = ${targetBase} + "/probe-capture?nonce="+${nonce}+"&_="+Date.now();`
        : `
var jsOri = location.origin;
var ckJs  = (function(){ try{return document.cookie||"(empty)"}catch(e){return "BLOCKED:"+e.message} })();
fetch(${targetBase} + "/echo-cookies", {credentials:${JSON.stringify(creds)}})
  .then(r=>r.json())
  .then(d=>{ window.parent.postMessage({type:"frame_probe_result",nonce:${nonce},result:d,jsOrigin:jsOri,cookieJs:ckJs},"*"); })
  .catch(e=>{ window.parent.postMessage({type:"frame_probe_result",nonce:${nonce},error:e.message,jsOrigin:jsOri,cookieJs:ckJs},"*"); });`;

    res.setHeader("Content-Type", "text/html");
    res.setHeader("Content-Security-Policy",
        "frame-ancestors https://*.aaa.lab https://*.bbb.lab");
    res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:monospace;font-size:11px;background:#050510;color:#7da;padding:8px;margin:0;line-height:1.6}
.y{color:#fbbf24}.g{color:#34d399}.r{color:#f87171}
</style></head><body>
<div class="y">frame-probe @ ${host}</div>
<div>method: ${method} | creds: ${creds} | target: ${target}</div>
<div>JS origin: <span class="y" id="jo"></span></div>
<div>document.cookie (JS): <span id="ck"></span></div>
<div id="st">running…</div>
<script>
document.getElementById("jo").textContent = location.origin;
var ck; try{ck=document.cookie||"(empty)"}catch(e){ck="BLOCKED:"+e.message}
document.getElementById("ck").textContent = ck;
${script}
<\/script></body></html>`);
});

// ── /sender-probe ─────────────────────────────────────────────────────────────
//  Loaded on zzz.aaa.lab to issue probe requests from that subdomain context.
//  Params:
//    delivery=direct|url-iframe|srcdoc
//    method=fetch|img
//    creds=include|omit|same-origin
//    target=host
//    sandbox=none|allow-scripts|allow-scripts allow-same-origin
//    nonce=string
app.get("/sender-probe", (req, res) => {
    const delivery = req.query.delivery || "direct";
    const method = req.query.method || "fetch";
    const creds = req.query.creds || "include";
    const nonce = JSON.stringify(req.query.nonce || "0");
    const host = req.headers.host;
    const target = String(req.query.target || host).replace(/[^a-zA-Z0-9.-]/g, "");
    const sandbox = req.query.sandbox || "allow-scripts";
    const targetBase = JSON.stringify(`https://${target}`);
    const innerNonce = `inner_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const directScript = method === "img" ? `
var img = new Image();
img.onload = img.onerror = function() {
  fetch(${targetBase} + "/probe-result")
    .then(r => r.json())
    .then(d => {
      window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},result:d,jsOrigin:location.origin,cookieJs:(document.cookie||"(empty)")}, "*");
    })
    .catch(e => {
      window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},error:e.message,jsOrigin:location.origin,cookieJs:(document.cookie||"(empty)")}, "*");
    });
};
img.src = ${targetBase} + "/probe-capture?nonce=" + Date.now() + "&_=" + Date.now();`
        : `
fetch(${targetBase} + "/echo-cookies", {credentials:${JSON.stringify(creds)}})
  .then(r=>r.json())
  .then(d=>{ window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},result:d,jsOrigin:location.origin,cookieJs:(document.cookie||"(empty)")}, "*"); })
  .catch(e=>{ window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},error:e.message,jsOrigin:location.origin,cookieJs:(document.cookie||"(empty)")}, "*"); });`;

    const urlIframeScript = `
var f = document.createElement("iframe");
f.style.width = "100%";
f.style.height = "120px";
f.style.border = "1px dashed #333";
${sandbox === "none"
            ? `f.removeAttribute("sandbox");`
            : `f.setAttribute("sandbox", ${JSON.stringify(sandbox)});`}
var inNonce = ${JSON.stringify(innerNonce)};
var qp = new URLSearchParams({method:${JSON.stringify(method)},creds:${JSON.stringify(creds)},nonce:inNonce,target:${JSON.stringify(target)}});
f.src = ${targetBase} + "/frame-probe?" + qp.toString();
window.addEventListener("message", function h(e){
  if(!e.data || e.data.type !== "frame_probe_result" || e.data.nonce !== inNonce) return;
  window.removeEventListener("message", h);
  var out = e.data.method === "img"
    ? fetch(${targetBase} + "/probe-result").then(r=>r.json()).then(d=>({result:d}))
    : Promise.resolve({result:e.data.result||null,error:e.data.error||null});
  out.then(function(x){
    window.parent.postMessage({
      type:"sender_probe_result",nonce:${nonce},result:x.result||null,error:x.error||null,
      jsOrigin:e.data.jsOrigin,cookieJs:e.data.cookieJs
    }, "*");
  }).catch(function(err){
    window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},error:err.message,jsOrigin:e.data.jsOrigin,cookieJs:e.data.cookieJs}, "*");
  });
});
document.body.appendChild(f);`;

    const srcdocScript = `
var f = document.createElement("iframe");
f.style.width = "100%";
f.style.height = "120px";
f.style.border = "1px dashed #333";
${sandbox === "none"
            ? `f.setAttribute("sandbox", "allow-scripts");`
            : `f.setAttribute("sandbox", ${JSON.stringify(sandbox)});`}
var inNonce = ${JSON.stringify(innerNonce)};
var done = false;
var timeoutId = setTimeout(function(){
  if (done) return;
  done = true;
  window.parent.postMessage({type:"sender_probe_result",nonce:${nonce},error:"sender-probe srcdoc timeout"}, "*");
}, 6000);
var srcdoc = "<!DOCTYPE html><html><body>" +
  "<div style=\\"display:none\\">srcdoc-probe</div>" +
  "<img src=\\"x\\" style=\\"display:none\\" onerror=\\"fetch('${`https://${target}/echo-cookies?capture=1&nonce=${encodeURIComponent(innerNonce)}`}',{credentials:'include'}).catch(function(){})\\" />" +
  "</body></html>";
f.srcdoc = srcdoc;
document.body.appendChild(f);
var started = Date.now();
(function poll(){
  if (done) return;
  fetch(${targetBase} + "/probe-result")
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (done) return;
      if (d && d.nonce === inNonce) {
        done = true;
        clearTimeout(timeoutId);
        window.parent.postMessage({
          type:"sender_probe_result",
          nonce:${nonce},
          result:d,
          error:null,
          jsOrigin:${JSON.stringify(sandbox.includes("allow-same-origin") ? "zzz.aaa.lab (srcdoc + allow-same-origin)" : "null")},
          cookieJs:"(captured via server)"
        }, "*");
        return;
      }
      if (Date.now() - started < 9000) setTimeout(poll, 150);
    })
    .catch(function(){
      if (Date.now() - started < 9000) setTimeout(poll, 150);
    });
})();
`;

    const runtime = delivery === "url-iframe"
        ? urlIframeScript
        : delivery === "srcdoc"
            ? srcdocScript
            : directScript;

    res.setHeader("Content-Type", "text/html");
    res.setHeader("Content-Security-Policy",
        "frame-ancestors https://*.aaa.lab https://*.bbb.lab");
    res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:monospace;font-size:11px;background:#050510;color:#7da;padding:8px;margin:0;line-height:1.6}
.y{color:#fbbf24}
</style></head><body>
<div class="y">sender-probe @ ${host}</div>
<div>delivery: ${delivery} | method: ${method} | target: ${target}</div>
<script>
${runtime}
<\/script></body></html>`);
});


// ── /probe-capture ────────────────────────────────────────────────────────────
//  Called via <img> tag from inside the sandboxed srcdoc iframe.
//  Returns a 1×1 transparent GIF (so img.onload fires).
//  Image requests bypass CORS → cookies are sent by the browser normally.
//  Server stores the received cookies in probeCapture for /probe-result to read.
const probeCapture = { result: null };

app.get("/probe-capture", (req, res) => {
    probeCapture.result = cookieInfo(req);
    const gif = Buffer.from(
        "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"
    );
    res.setHeader("Content-Type", "image/gif");
    res.setHeader("Cache-Control", "no-store");
    res.end(gif);
});

// ── /probe-result ─────────────────────────────────────────────────────────────
//  Called by the parent page (zzz.aaa.lab) to read what probe-capture captured.
//  No credentials needed — CORS allowed for any lab origin.
app.get("/probe-result", (req, res) => {
    const origin = req.headers.origin;
    if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Cache-Control", "no-store");
    res.json(probeCapture.result || null);
});

// ── fallback ──────────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.json({ status: "lab-server", site: SITE, host: req.headers.host });
});

app.listen(3000, () =>
    console.log(`[lab-server] SITE=${SITE} listening on :3000`));
