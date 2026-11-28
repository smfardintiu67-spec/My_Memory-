#!/usr/bin/env python3
# ============================================================
# server.py - "My Memory Book" local API + preview server
# by Shahriar Fardin
# ------------------------------------------------------------
# ZERO dependencies - plain Python 3 (standard library only).
# Same endpoints and same JSON as server.js (the Node version).
# Start it:
#
#     python3 server.py            (port 3000)
#     PORT=8080 python3 server.py  (custom port)
#
# NOTE: the graded website itself stays 100% static. This file
# is only a local helper - GitHub Pages simply ignores it.
# ============================================================

import json
import os
import random
import re
import struct
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "3000"))

MIME = {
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
    ".ico":  "image/x-icon",
}

IMG_EXT = {".jpg", ".jpeg", ".png", ".gif", ".svg"}
CACHE_EXT = IMG_EXT | {".woff", ".otf", ".ttf", ".eot"}


# ---------------- image size readers (pure stdlib) ----------------
def _jpeg_size(buf):
    off = 2
    n = len(buf)
    while off + 9 < n:
        if buf[off] != 0xFF:
            off += 1
            continue
        marker = buf[off + 1]
        if marker == 0xD8 or 0xD0 <= marker <= 0xD9:
            off += 2
            continue
        (seg_len,) = struct.unpack(">H", buf[off + 2:off + 4])
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", buf[off + 5:off + 9])
            return width, height
        off += 2 + seg_len
    return None


def image_size(abs_path, ext):
    try:
        with open(abs_path, "rb") as f:
            buf = f.read()
        if ext in (".jpg", ".jpeg"):
            s = _jpeg_size(buf)
            if s:
                return {"width": s[0], "height": s[1], "type": "jpeg"}
        if ext == ".png" and len(buf) > 24 and buf[12:16] == b"IHDR":
            w = int.from_bytes(buf[16:20], "big")
            h = int.from_bytes(buf[20:24], "big")
            return {"width": w, "height": h, "type": "png"}
        if ext == ".gif" and len(buf) > 10:
            w = int.from_bytes(buf[6:8], "little")
            h = int.from_bytes(buf[8:10], "little")
            return {"width": w, "height": h, "type": "gif"}
        if ext == ".svg":
            return {"type": "svg"}
    except Exception:
        pass
    return None


# ---------------- catalogs built once at startup ----------------
def build_catalog():
    base = os.path.join(ROOT, "images")
    catalog = {"ui": []}
    if not os.path.isdir(base):
        return catalog
    for entry in sorted(os.listdir(base)):
        abs_path = os.path.join(base, entry)
        if os.path.isdir(abs_path):
            catalog[entry] = []
            for f in sorted(os.listdir(abs_path)):
                ext = os.path.splitext(f)[1].lower()
                if ext not in IMG_EXT:
                    continue
                catalog[entry].append(make_image(entry, f, ext, os.path.join(abs_path, f)))
        elif os.path.isfile(abs_path):
            ext = os.path.splitext(entry)[1].lower()
            if ext in IMG_EXT:
                catalog["ui"].append(make_image("ui", entry, ext, abs_path))
    return catalog


def make_image(category, file_name, ext, abs_path):
    rel = "images/" + ("" if category == "ui" else category + "/") + file_name
    size = image_size(abs_path, ext)
    return {
        "file": file_name,
        "category": category,
        "type": size["type"] if size else ext[1:],
        "url": "/" + rel,
        "api": "/api/img/" + category + "/" + file_name,
        "bytes": os.path.getsize(abs_path),
        "width": size["width"] if size and "width" in size else None,
        "height": size["height"] if size and "height" in size else None,
    }


CATALOG = build_catalog()
CATEGORY_NAMES = sorted(k for k, v in CATALOG.items() if v)
IMAGE_TOTAL = sum(len(CATALOG[k]) for k in CATEGORY_NAMES)


def page_meta(file_name):
    with open(os.path.join(ROOT, file_name), "r", encoding="utf-8") as f:
        html = f.read()
    t = re.search(r"<title>([\s\S]*?)</title>", html, re.I)
    d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', html, re.I)
    h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", html, re.I)
    return {
        "url": "/" + file_name,
        "title": t.group(1).strip() if t else file_name,
        "heading": re.sub(r"<[^>]+>", "", h1.group(1)).strip() if h1 else "",
        "description": d.group(1).strip() if d else "",
        "bytes": len(html.encode("utf-8")),
    }


PAGES = [page_meta(f) for f in sorted(os.listdir(ROOT)) if f.endswith(".html")]

# ---------------- memory story data (mirrors js/script.js) ----------------
MOODS = {
    "peaceful":    {"label": "a peaceful memory",    "word": "calm"},
    "adventurous": {"label": "an adventurous memory", "word": "courage"},
    "joyful":      {"label": "a joyful memory",      "word": "laughter"},
    "nostalgic":   {"label": "a nostalgic memory",   "word": "warm tea"},
}

OPENERS = {
    "peaceful": [
        "Dear {name}, imagine {place} at golden hour. A quiet as soft as {word} settles over everything, and the day slows down just enough to be remembered forever.",
        "Dear {name}, some corners of {place} seem built for silence. You arrive, you breathe, and the {word} of the moment quietly becomes a memory you keep.",
    ],
    "adventurous": [
        "Dear {name}, pack light and dream big: {place} is calling. Bring your {word} with you - the trail always rewards exactly that.",
        "Dear {name}, every great story starts with one brave step toward {place}. Today your step turned into {word} - and the road noticed.",
    ],
    "joyful": [
        "Dear {name}, some days at {place} simply refuse to stop smiling. Yours is one of them - full of {word} and second helpings.",
        "Dear {name}, if happiness had an address, today it lived at {place}. The whole street smelled of {word} and good company.",
    ],
    "nostalgic": [
        "Dear {name}, years from now, the smell of {word} will bring {place} rushing back to you. Write today down somewhere safe.",
        "Dear {name}, memories are patient. One quiet evening, {place} will knock on your door again, carrying {word} and a photograph.",
    ],
}

PLACES = [
    {"name": "Cox's Bazar sea beach",         "photos": ["/images/home/hero-coxs-bazar.jpg", "/images/travel/travel-coxs-bazar.jpg"]},
    {"name": "the Sylhet tea gardens",        "photos": ["/images/home/hero-tea-garden.jpg", "/images/travel/travel-tea-plucking.jpg"]},
    {"name": "Sajek Valley above the clouds", "photos": ["/images/home/hero-sajek.jpg", "/images/travel/travel-hill-trail.jpg"]},
    {"name": "a quiet river village",         "photos": ["/images/travel/travel-boat.jpg", "/images/travel/travel-village.jpg"]},
    {"name": "the university library",        "photos": ["/images/education/edu-library.jpg", "/images/education/edu-campus.jpg"]},
]


def pick(seq):
    return random.choice(seq)


def make_story(name, mood_key, place, word):
    mood = MOODS.get(mood_key, MOODS["peaceful"])
    name = name or "dear friend"
    word = word or mood["word"]
    template = pick(OPENERS.get(mood_key, OPENERS["peaceful"]))
    return template.replace("{name}", name).replace("{place}", place).replace("{word}", word)


# ---------------- API payload builders ----------------
API_INDEX = {
    "name": "My Memory Book API",
    "author": "Shahriar Fardin",
    "version": "1.0.0",
    "endpoints": [
        {"method": "GET", "path": "/api",                    "description": "this endpoint list"},
        {"method": "GET", "path": "/api/health",             "description": "server status + counters"},
        {"method": "GET", "path": "/api/pages",              "description": "all 18 site pages with titles"},
        {"method": "GET", "path": "/api/images",             "description": "every photo grouped by category"},
        {"method": "GET", "path": "/api/images/random",      "description": "one random photo (?category=travel)"},
        {"method": "GET", "path": "/api/images/{category}",  "description": "photos of one category (home, travel, ...)"},
        {"method": "GET", "path": "/api/img/{category}/{file}", "description": "the image file itself, served by the API"},
        {"method": "GET", "path": "/api/memories",           "description": "moods, places and photos used by the story generator"},
        {"method": "GET", "path": "/api/memories/story",     "description": "generate a memory story (?name=&mood=&place=&word=)"},
        {"method": "GET", "path": "/api/search",             "description": "search all pages (?q=sunset)"},
        {"method": "GET", "path": "/api/credits",            "description": "photo credits"},
    ],
}


def api_response(pathname, query):
    """Returns (status_code, python_object). Raises nothing."""
    seg = [s for s in pathname.split("/") if s]  # ["api", ...]
    if len(seg) == 1:
        return 200, API_INDEX

    sub = seg[1]

    if sub == "health":
        import time
        return 200, {
            "status": "ok",
            "server": "memory-book-api",
            "version": "1.0.0",
            "uptimeSeconds": int(time.time() - STARTED),
            "pages": len(PAGES),
            "images": IMAGE_TOTAL,
            "categories": CATEGORY_NAMES,
            "startedAt": STARTED_ISO,
        }

    if sub == "pages":
        return 200, {"count": len(PAGES), "pages": PAGES}

    if sub == "credits":
        text = ""
        try:
            with open(os.path.join(ROOT, "images", "CREDITS.txt"), "r", encoding="utf-8") as f:
                text = f.read()
        except OSError:
            pass
        return 200, {"text": text, "photoCount": IMAGE_TOTAL}

    if sub == "images":
        if len(seg) == 2:
            filt = query.get("category")
            if filt:
                if filt not in CATALOG:
                    return 404, {"error": "unknown category", "valid": CATEGORY_NAMES}
                return 200, {"category": filt, "count": len(CATALOG[filt]), "images": CATALOG[filt]}
            grouped = {k: {"count": len(CATALOG[k]), "images": CATALOG[k]} for k in CATEGORY_NAMES}
            return 200, {"total": IMAGE_TOTAL, "categories": grouped}

        if seg[2] == "random":
            cat = query.get("category")
            pool = CATALOG[cat] if cat in CATALOG else CATALOG[pick(CATEGORY_NAMES)]
            return 200, {"image": pick(pool)}

        cat = seg[2]
        if cat not in CATALOG:
            return 404, {"error": "unknown category", "valid": CATEGORY_NAMES}
        return 200, {"category": cat, "count": len(CATALOG[cat]), "images": CATALOG[cat]}

    if sub == "memories" and len(seg) == 2:
        return 200, {
            "moods": [{"key": k, "label": v["label"], "word": v["word"]} for k, v in MOODS.items()],
            "places": PLACES,
            "storyEndpoint": "/api/memories/story?name=YourName&mood=peaceful&place=Cox's%20Bazar",
        }

    if sub == "memories" and len(seg) == 3 and seg[2] == "story":
        mood = query.get("mood") or ""
        if mood not in MOODS:
            mood = pick(list(MOODS.keys()))
        place = query.get("place") or pick(PLACES)["name"]
        return 200, {
            "name": query.get("name") or "dear friend",
            "mood": mood,
            "moodLabel": MOODS[mood]["label"],
            "place": place,
            "story": make_story(query.get("name"), mood, place, query.get("word")),
        }

    if sub == "search":
        q = (query.get("q") or "").strip().lower()
        if not q:
            return 400, {"error": "missing ?q= parameter", "example": "/api/search?q=sunset"}
        items = []
        for page in PAGES:
            with open(os.path.join(ROOT, page["url"][1:]), "r", encoding="utf-8") as f:
                html = f.read()
            text = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
            text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
            text = re.sub(r"<[^>]+>", " ", text)
            text = re.sub(r"\s+", " ", text)
            idx = text.lower().find(q)
            if idx == -1:
                continue
            start = max(0, idx - 60)
            items.append({
                "page": page["url"],
                "title": page["title"],
                "matches": text.lower().count(q),
                "snippet": ("..." if start > 0 else "") + text[start:idx + len(q) + 60].strip() + "...",
            })
            if len(items) >= 20:
                break
        return 200, {"query": q, "results": len(items), "items": items}

    return 404, {"error": "unknown API route", "hint": "GET /api lists every endpoint"}


# ---------------- HTTP handler ----------------
class Handler(BaseHTTPRequestHandler):
    server_version = "MemoryBookAPI/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[server] %s\n" % (fmt % args))

    def do_GET(self):
        self.route(head=False)

    def do_HEAD(self):
        self.route(head=True)

    def route(self, head):
        parts = urllib.parse.urlsplit(self.path)
        pathname = parts.path
        query = {k: v[0] for k, v in urllib.parse.parse_qs(parts.query).items()}
        from types import SimpleNamespace
        query = SimpleNamespace(get=query.get)

        if pathname == "/api" or pathname.startswith("/api/"):
            self.send_api(pathname, query, head)
        else:
            self.send_static(pathname, head)

    # ----- API -----
    def send_api(self, pathname, query, head):
        if pathname.startswith("/api/img/"):
            self.send_api_img(pathname, head)
            return
        code, payload = api_response(pathname, query)
        body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def send_api_img(self, pathname, head):
        seg = [s for s in pathname.split("/") if s]  # ["api","img",cat,file]
        if len(seg) != 4:
            self.send_json(404, {"error": "use /api/img/{category}/{file}"}, head)
            return
        cat, file_name = seg[2], seg[3]
        if cat not in CATALOG:
            self.send_json(404, {"error": "unknown category", "valid": CATEGORY_NAMES}, head)
            return
        img = next((i for i in CATALOG[cat] if i["file"] == file_name), None)
        if not img:
            self.send_json(404, {"error": "unknown image in category " + cat}, head)
            return
        self.send_file(os.path.join(ROOT, img["url"][1:]), head)

    # ----- static -----
    def send_static(self, pathname, head):
        try:
            decoded = urllib.parse.unquote(pathname)
        except Exception:
            return self.send_404(pathname, head)
        if ".." in decoded:
            return self.send_404(pathname, head)

        file_path = os.path.normpath(os.path.join(ROOT, decoded.lstrip("/")))
        if decoded.endswith("/"):
            file_path = os.path.join(file_path, "index.html")

        if not os.path.exists(file_path):
            if not os.path.splitext(file_path)[1] and os.path.exists(file_path + ".html"):
                file_path += ".html"
            else:
                return self.send_404(pathname, head)
        if os.path.isdir(file_path):
            file_path = os.path.join(file_path, "index.html")
            if not os.path.exists(file_path):
                return self.send_404(pathname, head)
        self.send_file(file_path, head)

    # ----- low-level senders -----
    def send_file(self, file_path, head):
        ext = os.path.splitext(file_path)[1].lower()
        size = os.path.getsize(file_path)
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(size))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "public, max-age=3600" if ext in CACHE_EXT else "no-cache")
        self.end_headers()
        if head:
            return
        with open(file_path, "rb") as f:
            while True:
                chunk = f.read(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def send_json(self, code, payload, head):
        body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def send_404(self, pathname, head):
        safe = pathname.replace("<", "&lt;")
        body = ("<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>404 - page not found</title>"
                "<style>body{font-family:Georgia,serif;background:#0f766e;color:#fff;display:grid;"
                "place-items:center;min-height:90vh;margin:0}div{text-align:center}h1{font-size:64px;"
                "margin:0}a{color:#f59e0b}</style></head><body><div><h1>404</h1>"
                "<p>Sorry - " + safe + " is not part of my memory book.</p>"
                "<p><a href=\"/\">Back to the home page</a></p></div></body></html>").encode("utf-8")
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)


import time  # noqa: E402  (used by /api/health)

STARTED = time.time()
STARTED_ISO = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(STARTED))


def main():
    try:
        server = ThreadingHTTPServer(("", PORT), Handler)
    except OSError:
        print("\nPort %d is already in use. Try:  PORT=%d python3 server.py\n" % (PORT, PORT + 1))
        sys.exit(1)
    lines = [
        "",
        "==========================================================",
        "  MY MEMORY BOOK - local API + preview server (Python)",
        "  by Shahriar Fardin",
        "----------------------------------------------------------",
        "  Website      -> http://localhost:%d/" % PORT,
        "  API index    -> http://localhost:%d/api" % PORT,
        "  Health       -> http://localhost:%d/api/health" % PORT,
        "  All photos   -> http://localhost:%d/api/images" % PORT,
        "  Random photo -> http://localhost:%d/api/images/random" % PORT,
        "  Story API    -> http://localhost:%d/api/memories/story?name=Friend" % PORT,
        "  Search       -> http://localhost:%d/api/search?q=sunset" % PORT,
        "----------------------------------------------------------",
        "  Pages: %d   Images: %d   Categories: %s" % (len(PAGES), IMAGE_TOTAL, ", ".join(CATEGORY_NAMES)),
        "  Press Ctrl+C to stop.",
        "==========================================================",
        "",
    ]
    print("\n".join(lines))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nBye!")
        server.server_close()


if __name__ == "__main__":
    main()
