/* ============================================================
   script.js  -  written by SM Fardin (my own JavaScript)
   ------------------------------------------------------------
   (1) Requirement (a): a welcoming message added with JS that
       appears ONLY on the top (index) page.
   (2) Requirement (c): my own interactive JS function - the
       "Memory Story Generator" - only on the index page. It
       takes the visitor's name, mood and place as input and
       writes a personalized memory card on the screen.
   (3) Hero image slideshow on the index page.
   (4) Photo lightbox for gallery images.
   (5) Scroll-reveal animations on every page.
   (6) Animated skill bars on the skills page.
   (7) Back-to-top button on every page.
   ============================================================ */

document.addEventListener("DOMContentLoaded", function () {

  /* ---------- which page are we on? ---------- */
  var path = window.location.pathname.toLowerCase();
  var onIndex = path.charAt(path.length - 1) === "/" ||
                path.slice(-10) === "index.html" ||
                document.getElementById("story-name") !== null;

  /* ==========================================================
     (a) WELCOME MESSAGE - index page only ("GOOD DAY" as requested)
     ========================================================== */
  if (onIndex) {
    var banner = document.createElement("div");
    banner.id = "welcome-banner";
    banner.innerHTML =
      '<div class="wb-title">Good day, dear visitor - welcome to my memory book!</div>' +
      '<div class="wb-sub"><span id="wb-typed"></span></div>';
    var page = document.getElementById("page");
    if (page) {
      page.insertBefore(banner, page.firstChild);
      /* a small typing effect for the second line */
      var typedText = "From Brahmanbaria rivers to Tokyo International University - every photo holds a story.";
      var i = 0;
      var timer = setInterval(function () {
        var target = document.getElementById("wb-typed");
        if (!target) { clearInterval(timer); return; }
        target.textContent = typedText.slice(0, i);
        i++;
        if (i > typedText.length) { clearInterval(timer); }
      }, 32);
    }
  }

  /* ==========================================================
     READING PROGRESS BAR - every page (smooth scroll animation)
     ========================================================== */
  var progressBar = document.createElement("div");
  progressBar.id = "scroll-progress";
  document.body.appendChild(progressBar);
  window.addEventListener("scroll", function () {
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, (window.pageYOffset / docHeight) * 100) : 0;
    progressBar.style.width = pct + "%";
  });

  /* ==========================================================
     (3) HERO IMAGE SLIDESHOW - index page only
     ========================================================== */
  if (onIndex) {
    var slideshow = document.querySelector(".hero-slideshow");
    if (slideshow) {
      var slides = slideshow.querySelectorAll("img");
      var dots = slideshow.querySelectorAll(".slide-dots span");
      var captions = [
        "Golden river sunset in Bangladesh - silent boat glides under the glowing Bengal sun.",
        "Tokyo International University (TIU) - international flags waving over my university campus.",
        "Meiji Jingu Gaien, Tokyo - golden autumn ginkgo avenue glowing under bright Japanese skies.",
        "Odaiba sunset crossing, Tokyo - modern avenues catching evening fire beneath the monorail.",
        "Golden hour by the sea - the kind of evening that fills my memory book.",
        "Green rice fields stretching to the horizon - where my Bangladeshi roots always live.",
        "Sajek Valley above the clouds - where effort and beauty finally meet.",
        "The tea gardens of Sylhet - emerald hills, gentle air, and peaceful silence."
      ];
      var currentSlide = 0;
      var totalSlides = slides.length;

      function showSlide(index) {
        for (var s = 0; s < totalSlides; s++) {
          slides[s].classList.remove("active");
          if (dots[s]) dots[s].classList.remove("active");
        }
        slides[index].classList.add("active");
        if (dots[index]) dots[index].classList.add("active");
        var cap = slideshow.querySelector(".slide-caption");
        if (cap) cap.textContent = captions[index] || "";
      }

      /* auto-rotate every 4 seconds */
      var slideInterval = setInterval(function () {
        currentSlide = (currentSlide + 1) % totalSlides;
        showSlide(currentSlide);
      }, 4000);

      /* clicking dots selects that slide */
      for (var d = 0; d < dots.length; d++) {
        (function (idx) {
          dots[idx].addEventListener("click", function () {
            currentSlide = idx;
            showSlide(currentSlide);
            clearInterval(slideInterval);
            slideInterval = setInterval(function () {
              currentSlide = (currentSlide + 1) % totalSlides;
              showSlide(currentSlide);
            }, 4000);
          });
        })(d);
      }

      showSlide(0);
    }
  }

  /* ==========================================================
     (c) MEMORY STORY GENERATOR - index page only
     ========================================================== */
  if (onIndex) {
    var moods = {
      peaceful:    { label: "a peaceful memory",    word: "calm" },
      adventurous: { label: "an adventurous memory", word: "courage" },
      joyful:      { label: "a joyful memory",      word: "laughter" },
      nostalgic:   { label: "a nostalgic memory",   word: "warm tea" }
    };

    var openers = {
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

    var storyCount = 0;

    function pickRandom(list) {
      return list[Math.floor(Math.random() * list.length)];
    }

    function makeStory(name, moodKey, place, word) {
      var mood = moods[moodKey] || moods.peaceful;
      if (!name) { name = "dear friend"; }
      if (!word) { word = mood.word; }
      var template = pickRandom(openers[moodKey] || openers.peaceful);
      return template
        .replace(/\{name\}/g, name)
        .replace(/\{place\}/g, place)
        .replace(/\{word\}/g, word);
    }

    function showStory(text, moodKey) {
      var out = document.getElementById("story-output");
      var txt = document.getElementById("story-text");
      var badge = document.getElementById("story-mood-badge");
      if (!out || !txt || !badge) { return; }
      storyCount++;
      badge.textContent = moods[moodKey] ? moods[moodKey].label : "memory card";
      badge.className = "story-mood m-" + moodKey;
      txt.textContent = text;
      out.hidden = false;
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    var goBtn = document.getElementById("story-go");
    var againBtn = document.getElementById("story-again");

    if (goBtn) {
      goBtn.addEventListener("click", function () {
        var name = document.getElementById("story-name").value.trim();
        var mood = document.getElementById("story-mood").value;
        var place = document.getElementById("story-place").value;
        showStory(makeStory(name, mood, place, ""), mood);
      });
    }
    if (againBtn) {
      againBtn.addEventListener("click", function () {
        var keys = Object.keys(moods);
        var mood = pickRandom(keys);
        var nameInput = document.getElementById("story-name");
        var name = nameInput ? nameInput.value.trim() : "";
        var select = document.getElementById("story-place");
        var place = select && select.options.length
          ? select.options[Math.floor(Math.random() * select.options.length)].text
          : "a beautiful place";
        showStory(makeStory(name, mood, place, ""), mood);
      });
    }
  }

  /* ==========================================================
     (4) PHOTO LIGHTBOX - works on gallery and all pages
     ========================================================== */
  var lbOverlay = document.createElement("div");
  lbOverlay.className = "lightbox-overlay";
  lbOverlay.innerHTML =
    '<button class="lightbox-close" title="Close">&times;</button>' +
    '<button class="lightbox-nav prev" title="Previous">&#8249;</button>' +
    '<button class="lightbox-nav next" title="Next">&#8250;</button>' +
    '<img src="" alt="">' +
    '<div class="lightbox-caption"></div>';
  document.body.appendChild(lbOverlay);

  var lbImg = lbOverlay.querySelector("img");
  var lbCap = lbOverlay.querySelector(".lightbox-caption");
  var lbImages = [];
  var lbIndex = 0;

  /* collect all gallery-grid image links */
  var galleryLinks = document.querySelectorAll("ul.gallery-grid li a");
  for (var g = 0; g < galleryLinks.length; g++) {
    var href = galleryLinks[g].getAttribute("href");
    if (href && (href.endsWith(".jpg") || href.endsWith(".png") || href.endsWith(".gif"))) {
      lbImages.push({
        src: href,
        alt: galleryLinks[g].querySelector("img") ? galleryLinks[g].querySelector("img").alt : ""
      });
      (function (idx) {
        galleryLinks[idx].addEventListener("click", function (e) {
          e.preventDefault();
          openLightbox(idx);
        });
      })(lbImages.length - 1);
    }
  }

  function openLightbox(idx) {
    lbIndex = idx;
    lbImg.src = lbImages[idx].src;
    lbCap.textContent = lbImages[idx].alt;
    lbOverlay.classList.add("show");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lbOverlay.classList.remove("show");
    document.body.style.overflow = "";
  }

  lbOverlay.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  lbOverlay.addEventListener("click", function (e) {
    if (e.target === lbOverlay) closeLightbox();
  });
  lbOverlay.querySelector(".lightbox-nav.prev").addEventListener("click", function (e) {
    e.stopPropagation();
    if (lbImages.length > 0) {
      lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
      lbImg.src = lbImages[lbIndex].src;
      lbCap.textContent = lbImages[lbIndex].alt;
    }
  });
  lbOverlay.querySelector(".lightbox-nav.next").addEventListener("click", function (e) {
    e.stopPropagation();
    if (lbImages.length > 0) {
      lbIndex = (lbIndex + 1) % lbImages.length;
      lbImg.src = lbImages[lbIndex].src;
      lbCap.textContent = lbImages[lbIndex].alt;
    }
  });

  /* keyboard navigation for lightbox */
  document.addEventListener("keydown", function (e) {
    if (!lbOverlay.classList.contains("show")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") lbOverlay.querySelector(".lightbox-nav.prev").click();
    if (e.key === "ArrowRight") lbOverlay.querySelector(".lightbox-nav.next").click();
  });

  /* ==========================================================
     GALLERY CATEGORY FILTERING (Instruction 4 & 5)
     ========================================================== */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var galleryItems = document.querySelectorAll("ul.gallery-grid li");
  if (filterBtns.length > 0 && galleryItems.length > 0) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var filter = btn.getAttribute("data-filter");
        galleryItems.forEach(function (item) {
          var cat = item.getAttribute("data-category");
          if (filter === "all" || cat === filter) {
            item.style.display = "";
            item.classList.add("visible");
          } else {
            item.style.display = "none";
          }
        });
        checkReveal();
      });
    });
  }

  /* ==========================================================
     (5) SCROLL-REVEAL ANIMATIONS - every page (with staggered delay)
     ========================================================== */
  var revealElements = document.querySelectorAll(
    "ul.memory-cards li, ul.gallery-grid li, ul.facts li, ul.timeline li, " +
    ".quote-box, .skill, .story-generator, .content-header, .hero-slideshow, .writer-card, .pano-banner, .story-feature, .song-box"
  );
  for (var r = 0; r < revealElements.length; r++) {
    revealElements[r].classList.add("reveal");
    revealElements[r].style.transitionDelay = ((r % 3) * 0.05) + "s";
  }

  function checkReveal() {
    var trigger = window.innerHeight * 1.02;
    var atBottom = (window.innerHeight + window.pageYOffset) >= (document.documentElement.scrollHeight - 80);
    for (var r = 0; r < revealElements.length; r++) {
      var top = revealElements[r].getBoundingClientRect().top;
      if (atBottom || top < trigger) {
        revealElements[r].classList.add("visible");
      }
    }
  }
  window.addEventListener("scroll", checkReveal);
  window.addEventListener("resize", checkReveal);
  window.addEventListener("load", checkReveal);
  checkReveal(); /* run once on load */

  /* ==========================================================
     (6) ANIMATED SKILL BARS - skills page
     ========================================================== */
  var skillFills = document.querySelectorAll(".skill-fill");
  if (skillFills.length > 0) {
    var skillObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("animate");
          skillObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    for (var sf = 0; sf < skillFills.length; sf++) {
      skillObserver.observe(skillFills[sf]);
    }
  }

  /* ==========================================================
     (7) BACK-TO-TOP BUTTON - every page
     ========================================================== */
  var topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "back-to-top";
  topBtn.innerHTML = "&#9650; Back to top";
  document.body.appendChild(topBtn);
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", function () {
    topBtn.style.display = (window.pageYOffset > 300) ? "block" : "none";
  });

  /* ==========================================================
     CONTACT PAGE HELPER - opens the visitor's email app
     ========================================================== */
  var sendBtn = document.getElementById("cf-send");
  if (sendBtn) {
    sendBtn.addEventListener("click", function () {
      var n = document.getElementById("cf-name");
      var m = document.getElementById("cf-msg");
      var subject = encodeURIComponent("Hello from my memory book visitor");
      var body = encodeURIComponent("Hi SM Fardin,\n\n" + (m && m.value ? m.value : "") +
        "\n\n- " + (n && n.value ? n.value : "a visitor"));
      window.location.href = "mailto:s26314007@al.tiu.ac.jp?subject=" + subject + "&body=" + body;
    });
  }
});
