# My Memory Book API — quick guide

The package now includes a small **local API + preview server** so you can run the
whole website (with every photo) on your own computer before publishing it.

The site itself stays 100% static — GitHub Pages ignores these two files, so they
do not affect your grade or the deployment.

## Start the server (pick ONE — both are zero-dependency)

```bash
# Option 1: Node.js (version 14+)
node server.js

# Option 2: Python 3 (no libraries to install)
python3 server.py
```

Both do exactly the same thing and start on **http://localhost:3000**.
Use a different port if 3000 is busy:

```bash
PORT=8080 node server.js
PORT=8080 python3 server.py
```

Then open http://localhost:3000/ in your browser — the full website works there,
including every image, the welcome banner and the Memory Story Generator.

## API endpoints

| Method | Path | What it returns |
|--------|------|-----------------|
| GET | `/api` | List of all endpoints (self-documenting) |
| GET | `/api/health` | Server status + page/image counters |
| GET | `/api/pages` | All 18 pages with titles and descriptions |
| GET | `/api/images` | **Every photo** (63 files) grouped by category |
| GET | `/api/images/random` | One random photo (`?category=travel` to filter) |
| GET | `/api/images/{category}` | Photos of one category: `home`, `travel`, `education`, `gallery`, `profile`, `memories`, `ui` |
| GET | `/api/img/{category}/{file}` | The image file itself, served by the API |
| GET | `/api/memories` | Moods, places + photos used by the story generator |
| GET | `/api/memories/story` | Generates a memory story (`?name=Fardin&mood=joyful&place=...`) |
| GET | `/api/search` | Full-text search of all pages (`?q=sunset`) |
| GET | `/api/credits` | Photo credits |

Every image entry includes the file name, category, byte size, real pixel
dimensions, its site URL and its API URL.

## Try it with curl

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/images/travel
curl "http://localhost:3000/api/images/random?category=gallery"
curl "http://localhost:3000/api/memories/story?name=Fardin&mood=adventurous&place=Sajek%20Valley"
curl "http://localhost:3000/api/search?q=sunset"
curl -o photo.jpg http://localhost:3000/api/img/travel/travel-boat.jpg
```

Or just open the URLs in your browser — JSON renders fine there too.

## Notes

- The API works **only while the server is running** and only on your machine.
  After you push to GitHub Pages, visitors use the normal static site — exactly
  what the assignment requires.
- Keeping `server.js`, `server.py` and this file in the repository is safe.
- Nothing here touches `index.html`, `css/style.css`, `js/script.js` or the
  graded footer/welcome-banner code.
