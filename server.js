#!/usr/bin/env node
/* ============================================================
   server.js - "My Memory Book" local API + preview server
   by Shahriar Fardin
   ------------------------------------------------------------
   ZERO dependencies - plain Node.js (v14 or newer). Start it:

       node server.js            (port 3000)
       PORT=8080 node server.js  (custom port)

   What it does:
     1) Serves the whole static website (all 18 pages, CSS, JS,
        fonts and ALL images in images/) exactly like GitHub
        Pages will - so you can test everything locally first.
     2) Exposes a small REST API under /api/ that lists every
        page and every photo, can search the site, and can
        generate memory stories (same engine as js/script.js).

   NOTE: the graded website itself stays 100% static. This file
   is only a local helper - GitHub Pages simply ignores it.
   ============================================================ */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const STARTED = Date.now();

/* ---------------- MIME types ---------------- */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css":  "text/css; charset=utf-8",
  ".js":   "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md":   "text/plain; charset=utf-8",
  ".txt":  "text/plain; charset=utf-8",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif":  "image/gif",
  ".svg":  "image/svg+xml",
  ".woff": "font/woff",
  ".otf":  "font/otf",
  ".ttf":  "font/ttf",
  ".eot":  "application/vnd.ms-fontobject",
  ".ico":  "image/x-icon"
};

const IMG_EXT = new Set([".jpg", ".jpeg", ".png", ".gif", ".svg"]);

/* ---------------- image size readers (pure Node, no libs) ---------------- */
function jpegSize(buf) {
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) { off++; continue; }
    const marker = buf[off + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9)) { off += 2; continue; }
    const len = buf.readUInt16BE(off + 2);
    const isSof = (marker >= 0xc0 && marker <= 0xcf) &&
                  marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      return { width: buf.readUInt16BE(off + 7), height: buf.readUInt16BE(off + 5) };
    }
    off += 2 + len;
  }
  return null;
}

function imageSize(absPath, ext) {
  try {
    const buf = fs.readFileSync(absPath);
    if (ext === ".jpg" || ext === ".jpeg") { const s = jpegSize(buf); if (s) { s.type = "jpeg"; return s; } }
    if (ext === ".png" && buf.length > 24 && buf.toString("ascii", 12, 16) === "IHDR") {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), type: "png" };
    }
    if (ext === ".gif" && buf.length > 10) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), type: "gif" };
    }
    if (ext === ".svg") { return { type: "svg" }; }
  } catch (e) { /* unreadable file - skip size */ }
  return null;
}

/* ---------------- build the image catalog once at startup ---------------- */
function buildCatalog() {
  const base = path.join(ROOT, "images");
  const out = { ui: [] };
  if (!fs.existsSync(base)) { return out; }
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    const abs = path.join(base, entry.name);
    if (entry.isDirectory()) {
      out[entry.name] = [];
      for (const f of fs.readdirSync(abs)) {
        const ext = path.extname(f).toLowerCase();
        if (!IMG_EXT.has(ext)) { continue; }
        out[entry.name].push(makeImage(entry.name, f, ext, path.join(abs, f)));
      }
    } else if (entry.isFile() && IMG_EXT.has(path.extname(entry.name).toLowerCase())) {
      const ext = path.extname(entry.name).toLowerCase();
      out.ui.push(makeImage("ui", entry.name, ext, abs));
    }
  }
  return out;
}

function makeImage(category, file, ext, absPath) {
  const rel = "images/" + (category === "ui" ? "" : category + "/") + file;
  const size = imageSize(absPath, ext);
  return {
    file: file,
    category: category,
    type: size ? size.type : ext.slice(1),
    url: "/" + rel,
    api: "/api/img/" + category + "/" + file,
    bytes: fs.statSync(absPath).size,
    width: size && size.width ? size.width : null,
    height: size && size.height ? size.height : null
  };
}

const CATALOG = buildCatalog();
const CATEGORY_NAMES = Object.keys(CATALOG).filter((k) => CATALOG[k].length > 0).sort();
const IMAGE_TOTAL = CATEGORY_NAMES.reduce((n, k) => n + CATALOG[k].length, 0);

/* ---------------- page catalog ---------------- */
function pageMeta(file) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descM = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const h1M = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return {
    url: "/" + file,
    title: titleM ? titleM[1].trim() : file,
    heading: h1M ? h1M[1].replace(/<[^>]+>/g, "").trim() : "",
    description: descM ? descM[1].trim() : "",
    bytes: Buffer.byteLength(html)
  };
}

const PAGES = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith(".html"))
  .sort()
  .map(pageMeta);

/* ---------------- memory story data (mirrors js/script.js) ---------------- */
const MOODS = {
  peaceful:    { label: "a peaceful memory",    word: "calm" },
  adventurous: { label: "an adventurous memory", word: "courage" },
  joyful:      { label: "a joyful memory",      word: "laughter" },
  nostalgic:   { label: "a nostalgic memory",   word: "warm tea" }
};

const OPENERS = {
  peaceful: [
    "Dear {name}, imagine {place} at golden hour. A quiet as soft as {word} settles over everything, and the day slows down just enough to be remembered forever.",
    "Dear {name}, some corners of {place} seem built for silence. You arrive, you breathe, and the {word} of the moment quietly becomes a memory you keep."
  ],
  adventurous: [
    "Dear {name}, pack light and dream big: {place} is calling. Bring your {word} with you - the trail always rewards exactly that.",
    "Dear {name}, every great story starts with one brave step toward {place}. Today your step turned into {word} - and the road noticed."
  ],
  joyful: [
    "Dear {name}, some days at {place} simply refuse to stop smiling. Yours is one of them - full of {word} and second helpings.",
    "Dear {name}, if happiness had an address, today it lived at {place}. The whole street smelled of {word} and good company."
  ],
  nostalgic: [
    "Dear {name}, years from now, the smell of {word} will bring {place} rushing back to you. Write today down somewhere safe.",
    "Dear {name}, memories are patient. One quiet evening, {place} will knock on your door again, carrying {word} and a photograph."
  ]
};

const PLACES = [
  { name: "Cox's Bazar sea beach",         photos: ["/images/home/hero-coxs-bazar.jpg", "/images/travel/travel-coxs-bazar.jpg"] },
  { name: "the Sylhet tea gardens",        photos: ["/images/home/hero-tea-garden.jpg", "/images/travel/travel-tea-plucking.jpg"] },
  { name: "Sajek Valley above the clouds", photos: ["/images/home/hero-sajek.jpg", "/images/travel/travel-hill-trail.jpg"] },
  { name: "a quiet river village",         photos: ["/images/travel/travel-boat.jpg", "/images/travel/travel-village.jpg"] },
  { name: "the university library",        photos: ["/images/education/edu-library.jpg", "/images/education/edu-campus.jpg"] }
];

function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

function makeStory(name, moodKey, place, word) {
  const mood = MOODS[moodKey] || MOODS.peaceful;
  if (!name) { name = "dear friend"; }
  if (!word) { word = mood.word; }
  const template = pick(OPENERS[moodKey] || OPENERS.peaceful);
  return template
    .replace(/\{name\}/g, name)
    .replace(/\{place\}/g, place)
    .replace(/\{word\}/g, word);
}

/* ---------------- small helpers ---------------- */
function json(res, code, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache"
  });
  res.end(body);
}

function sendFile(req, res, absPath) {
  const ext = path.extname(absPath).toLowerCase();
  const stat = fs.statSync(absPath);
  const headers = {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": stat.size,
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": (IMG_EXT.has(ext) || [".woff", ".otf", ".ttf", ".eot"].includes(ext))
      ? "public, max-age=3600"
      : "no-cache"
  };
  res.writeHead(200, headers);
  if (req.method === "HEAD") { res.end(); return; }
  fs.createReadStream(absPath).pipe(res);
}

function notFoundStatic(req, res, pathname) {
  const body = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>404 - page not found</title>" +
    "<style>body{font-family:Georgia,serif;background:#0f766e;color:#fff;display:grid;place-items:center;min-height:90vh;margin:0}" +
    "div{text-align:center}h1{font-size:64px;margin:0}a{color:#f59e0b}</style></head><body><div>" +
    "<h1>404</h1><p>Sorry - " + pathname.replace(/</g, "&lt;") + " is not part of my memory book.</p>" +
    "<p><a href=\"/\">Back to the home page</a></p></div></body></html>";
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Content-Length": Buffer.byteLength(body) });
  res.end(req.method === "HEAD" ? undefined : body);
}

/* ---------------- API handlers ---------------- */
const API_INDEX = {
  name: "My Memory Book API",
  author: "Shahriar Fardin",
  version: "1.0.0",
  endpoints: [
    { method: "GET", path: "/api",                    description: "this endpoint list" },
    { method: "GET", path: "/api/health",             description: "server status + counters" },
    { method: "GET", path: "/api/pages",              description: "all 18 site pages with titles" },
    { method: "GET", path: "/api/images",             description: "every photo grouped by category" },
    { method: "GET", path: "/api/images/random",      description: "one random photo (?category=travel)" },
    { method: "GET", path: "/api/images/{category}",  description: "photos of one category (home, travel, ...)" },
    { method: "GET", path: "/api/img/{category}/{file}", description: "the image file itself, served by the API" },
    { method: "GET", path: "/api/memories",           description: "moods, places and photos used by the story generator" },
    { method: "GET", path: "/api/memories/story",     description: "generate a memory story (?name=&mood=&place=&word=)" },
    { method: "GET", path: "/api/search",             description: "search all pages (?q=sunset)" },
    { method: "GET", path: "/api/credits",            description: "photo credits" }
  ]
};

function handleApi(req, res, pathname, query) {
  const seg = pathname.split("/").filter(Boolean); // ["api", ...]

  /* /api or /api/ */
  if (seg.length === 1) { return json(res, 200, API_INDEX); }

  const sub = seg[1];

  if (sub === "health") {
    return json(res, 200, {
      status: "ok",
      server: "memory-book-api",
      version: "1.0.0",
      uptimeSeconds: Math.round((Date.now() - STARTED) / 1000),
      pages: PAGES.length,
      images: IMAGE_TOTAL,
      categories: CATEGORY_NAMES,
      startedAt: new Date(STARTED).toISOString()
    });
  }

  if (sub === "pages") {
    return json(res, 200, { count: PAGES.length, pages: PAGES });
  }

  if (sub === "credits") {
    let text = "";
    try { text = fs.readFileSync(path.join(ROOT, "images", "CREDITS.txt"), "utf8"); } catch (e) {}
    return json(res, 200, { text: text, photoCount: IMAGE_TOTAL });
  }

  if (sub === "images") {
    /* /api/images */
    if (seg.length === 2) {
      const filter = query.get("category");
      if (filter) {
        if (!CATALOG[filter]) {
          return json(res, 404, { error: "unknown category", valid: CATEGORY_NAMES });
        }
        return json(res, 200, { category: filter, count: CATALOG[filter].length, images: CATALOG[filter] });
      }
      const grouped = {};
      let total = 0;
      for (const k of CATEGORY_NAMES) { grouped[k] = { count: CATALOG[k].length, images: CATALOG[k] }; total += CATALOG[k].length; }
      return json(res, 200, { total: total, categories: grouped });
    }

    /* /api/images/random */
    if (seg[2] === "random") {
      const cat = query.get("category");
      const pool = (cat && CATALOG[cat]) ? CATALOG[cat] : CATALOG[CATEGORY_NAMES[Math.floor(Math.random() * CATEGORY_NAMES.length)]];
      return json(res, 200, { image: pick(pool) });
    }

    /* /api/images/{category} */
    const cat = seg[2];
    if (!CATALOG[cat]) {
      return json(res, 404, { error: "unknown category", valid: CATEGORY_NAMES });
    }
    return json(res, 200, { category: cat, count: CATALOG[cat].length, images: CATALOG[cat] });
  }

  /* /api/img/{category}/{file} - the binary image itself */
  if (sub === "img" && seg.length === 4) {
    const cat = seg[2];
    const file = seg[3];
    if (!CATALOG[cat]) {
      return json(res, 404, { error: "unknown category", valid: CATEGORY_NAMES });
    }
    const img = CATALOG[cat].find((i) => i.file === file);
    if (!img) {
      return json(res, 404, { error: "unknown image in category " + cat });
    }
    return sendFile(req, res, path.join(ROOT, img.url.slice(1)));
  }

  if (sub === "memories") {
    /* /api/memories */
    if (seg.length === 2) {
      return json(res, 200, {
        moods: Object.keys(MOODS).map((k) => ({ key: k, label: MOODS[k].label, word: MOODS[k].word })),
        places: PLACES,
        storyEndpoint: "/api/memories/story?name=YourName&mood=peaceful&place=Cox's%20Bazar"
      });
    }
    /* /api/memories/story */
    if (seg[2] === "story") {
      let mood = query.get("mood") || "";
      if (!MOODS[mood]) { mood = pick(Object.keys(MOODS)); }
      let place = query.get("place") || "";
      if (!place) { place = pick(PLACES).name; }
      const story = makeStory(query.get("name"), mood, place, query.get("word"));
      return json(res, 200, {
        name: query.get("name") || "dear friend",
        mood: mood,
        moodLabel: MOODS[mood].label,
        place: place,
        story: story
      });
    }
    return json(res, 404, { error: "unknown memories route", valid: ["/api/memories", "/api/memories/story"] });
  }

  if (sub === "search") {
    const q = (query.get("q") || "").trim().toLowerCase();
    if (!q) {
      return json(res, 400, { error: "missing ?q= parameter", example: "/api/search?q=sunset" });
    }
    const results = [];
    for (const page of PAGES) {
      const html = fs.readFileSync(path.join(ROOT, page.url.slice(1)), "utf8");
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
      const idx = text.toLowerCase().indexOf(q);
      if (idx === -1) { continue; }
      const from = Math.max(0, idx - 60);
      results.push({
        page: page.url,
        title: page.title,
        matches: text.toLowerCase().split(q).length - 1,
        snippet: (from > 0 ? "..." : "") + text.slice(from, idx + q.length + 60).trim() + "..."
      });
      if (results.length >= 20) { break; }
    }
    return json(res, 200, { query: q, results: results.length, items: results });
  }

  return json(res, 404, { error: "unknown API route", hint: "GET /api lists every endpoint" });
}

/* ---------------- static file handler ---------------- */
function handleStatic(req, res, pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch (e) { return notFoundStatic(req, res, pathname); }
  if (decoded.includes("..")) { return notFoundStatic(req, res, pathname); }

  let filePath = path.join(ROOT, decoded);
  if (decoded.endsWith("/")) { filePath = path.join(filePath, "index.html"); }

  if (!fs.existsSync(filePath)) {
    /* clean URLs: /about -> /about.html */
    if (!path.extname(filePath) && fs.existsSync(filePath + ".html")) {
      filePath += ".html";
    } else {
      return notFoundStatic(req, res, pathname);
    }
  }
  if (fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
    if (!fs.existsSync(filePath)) { return notFoundStatic(req, res, pathname); }
  }
  return sendFile(req, res, filePath);
}

/* ---------------- server + router ---------------- */
const server = http.createServer(function (req, res) {
  let parsed;
  try { parsed = new URL(req.url, "http://localhost"); } catch (e) {
    return json(res, 400, { error: "bad request" });
  }
  if (parsed.pathname === "/api" || parsed.pathname.startsWith("/api/")) {
    return handleApi(req, res, parsed.pathname, parsed.searchParams);
  }
  return handleStatic(req, res, parsed.pathname);
});

server.on("error", function (err) {
  if (err.code === "EADDRINUSE") {
    console.error("\nPort " + PORT + " is already in use. Try:  PORT=" + (PORT + 1) + " node server.js\n");
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, function () {
  const lines = [
    "",
    "==========================================================",
    "  MY MEMORY BOOK - local API + preview server",
    "  by Shahriar Fardin",
    "----------------------------------------------------------",
    "  Website      -> http://localhost:" + PORT + "/",
    "  API index    -> http://localhost:" + PORT + "/api",
    "  Health       -> http://localhost:" + PORT + "/api/health",
    "  All photos   -> http://localhost:" + PORT + "/api/images",
    "  Random photo -> http://localhost:" + PORT + "/api/images/random",
    "  Story API    -> http://localhost:" + PORT + "/api/memories/story?name=Friend",
    "  Search       -> http://localhost:" + PORT + "/api/search?q=sunset",
    "----------------------------------------------------------",
    "  Pages: " + PAGES.length + "   Images: " + IMAGE_TOTAL +
      "   Categories: " + CATEGORY_NAMES.join(", "),
    "  Press Ctrl+C to stop.",
    "==========================================================",
    ""
  ];
  console.log(lines.join("\n"));
});
