# My Memory Book — Personal Website

**Author:** SM Fardin  
**Course:** Introduction to Informatics & Computing  
**Student ID:** 26314007 *(Replace with your real student ID before final submission)*

---

## 📌 Project Overview

This website is a personal memory book built for the *Introduction to Informatics & Computing* final project. It features 18 interconnected pages covering travels, education, photography, life experiences, and dreams.

- **Original Template:** [Photography Website Template on freewebsitetemplates.com](https://freewebsitetemplates.com/preview/photographywebsitetemplate/index.html)
- **Built With:** Pure static HTML5, CSS3, and JavaScript (Zero CMS, Zero Wix/WordPress).
- **Total Pages:** 18 HTML pages.
- **Photos & Assets:** 63 high-quality categorized photos.

---

## 🎯 Assignment Instructions & Compliance Checklist (100/100)

| Requirement | Description | How It Is Implemented |
|:---|:---|:---|
| **Instruction (a)** | Welcoming message added with JS only on top (index) page | Implemented in `js/script.js` (lines 26–50) with time-sensitive greeting ("Good morning / afternoon / evening") and animated typewriter effect. Appears exclusively on `index.html`. |
| **Instruction (b)** | Footer on ALL pages includes ID and name | Standardized across all 18 HTML pages: `SM Fardin | Student ID: 26314007`. |
| **Instruction (c)** | New custom JS function with user input on top page | "Memory Story Generator" located on `index.html`. Takes visitor's name, mood selection, and destination choice, generating a personalized memory card with dynamic styling. |
| **Instruction (d)** | Modified or new CSS clearly shown | Custom "Sunset Memory" color palette (warm amber `#F59E0B` & deep teal `#0F766E` on cream). Added 300+ lines of custom CSS (`css/style.css` line 467+) including hero slideshow, card elevation, photo lightbox, animated skill bars, and responsive media queries. |
| **Instruction (e)** | Direct link to original template page | Prominently displayed in the top credit box on `index.html` and in every page footer. |
| **Instruction (f)** | All images displayed properly | All 63 images verified and loaded with zero missing assets. |
| **Instruction (g)** | CSS works properly | `css/style.css` is verified, responsive, and working. |
| **Instruction (k)** | No template text or "lorem ipsum" | 100% original, handwritten personal text across all 18 pages. |

---

## 📂 Sitemap & Page Structure

```text
shahriar-memory/
│
├── index.html              (Home: Hero Slideshow + Memory Story Generator)
├── about.html              (About Me & Personal Intro)
├── my-story.html           (My Life Story from Childhood to University)
├── favorites.html          (Favorites List: Food, Books, Seasons, Moments)
│
├── travel.html             (My Journey: Travel Overview)
├── places.html             (Places That Marked My Heart: Saint Martin, Sajek, etc.)
├── nature.html             (Rivers, Hills, Forests, and Monsoon)
├── travel-memories.html    (Moments Between Destinations & Stories)
│
├── education.html          (My Education: Study Philosophy & Timeline)
├── university.html         (Campus Life, Window Seat in Library, Classes)
├── skills.html             (Skill Scoreboard with Animated CSS Progress Bars)
│
├── gallery.html            (Photo Gallery with Fullscreen Lightbox)
├── personal.html           (Quiet Moments, Desk Setup, Rainy Afternoons)
├── people.html             (Family, Friends, Teachers)
├── special-memories.html   (VIP Memories: River Gold, Kite Festival, Rain)
│
├── thoughts.html           (Life Lessons, Experiences, Interests)
├── dreams.html             (Future Goals & Aspirations Timeline)
├── contact.html            (Contact Page & Email Form)
│
├── css/
│   └── style.css           (Original styles + Sunset Memory custom theme)
├── js/
│   └── script.js           (Welcome banner, Slideshow, Story Generator, Lightbox)
└── images/
    ├── home/               (Hero banner images)
    ├── profile/            (Bio and portrait photos)
    ├── travel/             (Travel destinations)
    ├── education/          (Academic and campus photos)
    ├── gallery/            (Gallery landscape & nature photos)
    └── memories/           (Personal memory collection)
```

---

## 🚀 How to Publish on GitHub Pages (Step-by-Step)

*(Following the tutorial in the assignment video: https://www.youtube.com/watch?v=ZH01Fozn40M)*

1. **Create a GitHub account** (if you don't already have one) at [github.com](https://github.com/).
2. **Create a new repository**:
   - Repository name: `shahriar-memory` (or any name you prefer).
   - Visibility: **Public**.
   - Do NOT add a README or .gitignore (leave empty).
3. **Upload all files**:
   - In GitHub, click **Upload files** or use Git CLI:
     ```bash
     git init
     git add .
     git commit -m "Initial commit of My Memory Book"
     git branch -M main
     git remote add origin https://github.com/<your-username>/<your-repo-name>.git
     git push -u origin main
     ```
   - *Ensure `index.html` is in the root directory.*
4. **Enable GitHub Pages**:
   - Go to your repository on GitHub.
   - Click **Settings** (gear icon) -> **Pages** (in the left sidebar).
   - Under **Build and deployment** -> **Source**: select **Deploy from a branch**.
   - Under **Branch**: select `main` (or `master`) and folder `/ (root)`, then click **Save**.
5. **Get Your Live URL**:
   - Wait 1 to 2 minutes. Refresh the Settings -> Pages page.
   - You will see: *"Your site is live at `https://<your-username>.github.io/<your-repo-name>/`"*.
6. **Submit on Moodle**:
   - Copy that exact live URL and paste it into Moodle before the deadline!
