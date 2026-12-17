(function () {
  "use strict";

  const STORAGE_KEYS = Object.freeze({
    expenses: "universalroam_expenses_v1",
    bucket: "universalroam_bucket_v1",
    members: "universalroam_split_members_v1"
  });

  const ROUTE_STOPS = [
    {
      id: "agra",
      stopNumber: 1,
      city: "Agra",
      region: "Uttar Pradesh",
      mood: "heritage",
      dailyCost: 1800,
      badge: "STOP 1 • PUBLISHED STORY • HERITAGE",
      summary: "Early-morning riverside walks, marble courtyards, and calm heritage lanes in Agra.",
      note: "Start near the riverfront before sunrise, keep afternoon hours indoors for courtyard architecture, and use local cycle-rickshaws for short hops."
    },
    {
      id: "delhi",
      stopNumber: 2,
      city: "Delhi",
      region: "Delhi NCR",
      mood: "city",
      dailyCost: 2200,
      badge: "STOP 2 • PUBLISHED STORY • CITY",
      summary: "Tree-lined avenues, old quarters, and practical metro-linked routes across Delhi.",
      note: "Pair metro lines with short walking loops in Central and Old Delhi, and plan food stops around morning or late-afternoon markets."
    },
    {
      id: "goa",
      stopNumber: 3,
      city: "Goa",
      region: "Goa Coast",
      mood: "coastal",
      dailyCost: 2600,
      badge: "STOP 3 • BUCKET LIST • COASTAL",
      summary: "Quiet coastal coves, palm-lined roads, and slow sunset walks along Goa.",
      note: "Favor quieter southern or inner-village lanes over crowded strips, and rent two-wheelers or use local buses for relaxed daily pacing."
    },
    {
      id: "jaipur",
      stopNumber: 4,
      city: "Jaipur",
      region: "Rajasthan",
      mood: "heritage",
      dailyCost: 2000,
      badge: "STOP 4 • PUBLISHED STORY • HERITAGE",
      summary: "Rose-tinted bazaars, stepwells, and hillside forts overlooking Jaipur.",
      note: "Visit hilltop forts early in the morning for cooler air and clear views, then explore old-city block-print lanes later in the day."
    },
    {
      id: "rishikesh",
      stopNumber: 5,
      city: "Rishikesh",
      region: "Uttarakhand",
      mood: "mountain",
      dailyCost: 2100,
      badge: "STOP 5 • BUCKET LIST • MOUNTAIN",
      summary: "Ganges riverbanks, suspension footbridges, and foothill trails in Rishikesh.",
      note: "Walk along the upper ghats at dawn and dusk, keep footwear grippy near stone steps, and build a slow buffer day for hill transit."
    }
  ];

  const state = {
    activeToolTab: "budget",
    activeStopId: "agra",
    expenses: loadJson(STORAGE_KEYS.expenses, []),
    bucketItems: loadJson(STORAGE_KEYS.bucket, [
      { id: "b-1", title: "Agra early-morning heritage loop", done: false },
      { id: "b-2", title: "Delhi old-quarter & metro walk", done: false },
      { id: "b-3", title: "Goa coastal cove & sunset trail", done: false }
    ]),
    splitMembers: loadJson(STORAGE_KEYS.members, ["Aarav", "Meera"])
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  function formatINR(num) {
    const clean = Number.isFinite(num) ? Math.round(num) : 0;
    return "&#8377;" + clean.toLocaleString("en-IN");
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ========================================================================
     WORDPRESS FEATURED POST SYNC (WITH SAFE FALLBACKS)
     ======================================================================== */
  async function syncWordPressPosts() {
    const endpoint = window.WP_POSTS_ENDPOINT;
    const gridEl = document.getElementById("curated-stories-grid");
    if (!endpoint || !gridEl) return;

    try {
      const res = await fetch(endpoint);
      if (!res.ok) return;
      const posts = await res.json();
      if (!Array.isArray(posts) || posts.length === 0) return;

      const fallbackKeys = ["agra", "delhi", "goa", "jaipur", "rishikesh", "fallback"];
      gridEl.innerHTML = posts.slice(0, 3).map((post, idx) => {
        const key = fallbackKeys[idx % fallbackKeys.length];
        const imgUrl =
          typeof window.resolveRoamImageUrl === "function"
            ? window.resolveRoamImageUrl(post, key)
            : window.DEFAULT_IMAGES.fallback;
        const rawExcerpt = post.excerpt && post.excerpt.rendered
          ? post.excerpt.rendered.replace(/<[^>]*>/g, "").trim()
          : "Curated route notes and slow travel pacing.";
        const titleText = post.title && post.title.rendered
          ? post.title.rendered.replace(/<[^>]*>/g, "").trim()
          : "Route Story";
        const stopId = ROUTE_STOPS[idx % ROUTE_STOPS.length].id;

        return (
          '<article class="editorial-card" data-stop-id="' +
          escapeHtml(stopId) +
          '">' +
          '<img class="editorial-card-img" src="' +
          escapeHtml(imgUrl) +
          '" alt="' +
          escapeHtml(titleText) +
          '" loading="lazy" onerror="this.onerror=null;this.src=\'' +
          escapeHtml(window.DEFAULT_IMAGES.fallback) +
          '\';" />' +
          '<div class="editorial-card-overlay" aria-hidden="true"></div>' +
          '<div class="editorial-card-body">' +
          '<span class="editorial-card-badge">0' +
          (idx + 1) +
          " &bull; WORDPRESS ROUTE</span>" +
          '<h3 style="margin: 0; font-size: 1.25rem;">' +
          escapeHtml(titleText) +
          "</h3>" +
          '<p class="editorial-card-excerpt">' +
          escapeHtml(rawExcerpt.slice(0, 125)) +
          "</p>" +
          '<div><a href="#roam-map" data-locate-stop="' +
          escapeHtml(stopId) +
          '" class="btn-ghost">Locate on Map</a></div>' +
          "</div></article>"
        );
      }).join("");
    } catch (_err) {
      // Keep initial curated cards when WordPress endpoint is unreachable
    }
  }

  /* ========================================================================
     INTERACTIVE ROUTE MAP & STOP STRIP
     ======================================================================== */
  function renderStopStrip(activeId) {
    const stripEl = document.getElementById("route-stop-strip");
    if (!stripEl) return;

    stripEl.innerHTML = ROUTE_STOPS.map((stop) => {
      const activeClass = stop.id === activeId ? " is-active" : "";
      return (
        '<button type="button" class="route-stop-btn' +
        activeClass +
        '" data-stop-id="' +
        stop.id +
        '">' +
        '<div class="meta-text">STOP ' +
        stop.stopNumber +
        " &bull; " +
        stop.region.toUpperCase() +
        "</div>" +
        '<div style="font-weight: 700; font-size: 1rem; margin: 2px 0;">' +
        stop.city +
        "</div>" +
        '<div class="meta-text">' +
        formatINR(stop.dailyCost) +
        "/day</div>" +
        "</button>"
      );
    }).join("");
  }

  function highlightSvgStop(activeId) {
    const nodes = document.querySelectorAll("#roam-route-svg .map-stop-node");
    nodes.forEach((node) => {
      const isMatch = node.getAttribute("data-stop-id") === activeId;
      node.classList.toggle("is-active", isMatch);
      const outerHalo = node.querySelector("circle");
      if (outerHalo) {
        outerHalo.setAttribute(
          "fill",
          isMatch ? "rgba(217,119,54,0.28)" : "rgba(255,255,255,0.12)"
        );
      }
    });
  }

  function selectStop(stopId, openNote) {
    const stop = ROUTE_STOPS.find((item) => item.id === stopId) || ROUTE_STOPS[0];
    state.activeStopId = stop.id;

    const badgeEl = document.getElementById("inspector-badge");
    const titleEl = document.getElementById("inspector-title");
    const metaEl = document.getElementById("inspector-meta");
    const summaryEl = document.getElementById("inspector-summary");
    const readerEl = document.getElementById("map-story-reader");

    if (badgeEl) badgeEl.textContent = stop.badge;
    if (titleEl) titleEl.textContent = stop.city;
    if (metaEl) {
      metaEl.innerHTML = stop.region + " &bull; Est. " + formatINR(stop.dailyCost) + "/day";
    }
    if (summaryEl) summaryEl.textContent = stop.summary;

    highlightSvgStop(stop.id);
    renderStopStrip(stop.id);

    if (readerEl && openNote) {
      readerEl.hidden = false;
      readerEl.innerHTML =
        '<div class="eyebrow">ROUTE NOTE &bull; ' +
        stop.city.toUpperCase() +
        "</div>" +
        '<h3 style="margin: 4px 0 8px;">' +
        stop.city +
        " — Field Notes</h3>" +
        '<p style="margin: 0; color: rgba(255,255,255,0.88);">' +
        escapeHtml(stop.note) +
        "</p>";
    }
  }

  function initRouteMap() {
    selectStop(state.activeStopId, false);

    document.addEventListener("click", (event) => {
      const stopTarget = event.target.closest("[data-stop-id], [data-locate-stop]");
      if (stopTarget) {
        const id =
          stopTarget.getAttribute("data-stop-id") ||
          stopTarget.getAttribute("data-locate-stop");
        if (id) {
          selectStop(id, false);
        }
      }

      const filterBtn = event.target.closest("[data-map-filter]");
      if (filterBtn) {
        const filterVal = filterBtn.getAttribute("data-map-filter");
        document.querySelectorAll("[data-map-filter]").forEach((btn) => {
          btn.classList.toggle("is-active", btn === filterBtn);
        });
        selectStop(filterVal === "bucket" ? "goa" : "agra", false);
      }
    });

    const noteBtn = document.getElementById("read-route-note-btn");
    if (noteBtn) {
      noteBtn.addEventListener("click", () => selectStop(state.activeStopId, true));
    }

    const useBudgetBtn = document.getElementById("use-daily-budget-btn");
    if (useBudgetBtn) {
      useBudgetBtn.addEventListener("click", () => {
        const stop = ROUTE_STOPS.find((s) => s.id === state.activeStopId) || ROUTE_STOPS[0];
        const foodTransitInput = document.getElementById("bp-food-transit-cost");
        if (foodTransitInput) {
          foodTransitInput.value = String(stop.dailyCost);
          recalcBudgetPlanner();
        }
        setActiveToolTab("budget");
        document.getElementById("money-suite")?.scrollIntoView({ behavior: "smooth" });
      });
    }

    const searchForm = document.getElementById("roam-search-form");
    if (searchForm) {
      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = (document.getElementById("roam-destination-input")?.value || "")
          .trim()
          .toLowerCase();
        const mood = document.getElementById("roam-mood-select")?.value || "all";
        const days = Math.max(1, Number(document.getElementById("roam-days-input")?.value || 4));

        const bpDays = document.getElementById("bp-days");
        if (bpDays) {
          bpDays.value = String(days);
          recalcBudgetPlanner();
        }

        let matched = null;
        if (query) {
          matched = ROUTE_STOPS.find(
            (s) =>
              s.city.toLowerCase().includes(query) ||
              s.region.toLowerCase().includes(query) ||
              s.mood.toLowerCase().includes(query)
          );
        }
        if (!matched && mood !== "all") {
          matched = ROUTE_STOPS.find((s) => s.mood === mood);
        }
        selectStop(matched ? matched.id : "agra", false);
        document.getElementById("roam-map")?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }

  /* ========================================================================
     3-TAB SUITE: BUDGET PLANNER, EXPENSE TRACKER & ROOM/GROUP SPLIT
     ======================================================================== */
  function setActiveToolTab(tabName) {
    const validTabs = ["budget", "expenses", "split"];
    state.activeToolTab = validTabs.includes(tabName) ? tabName : "budget";

    document.querySelectorAll("[data-tool-tab]").forEach((btn) => {
      const isActive = btn.getAttribute("data-tool-tab") === state.activeToolTab;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    document.querySelectorAll("[data-tool-panel]").forEach((panel) => {
      const isMatch = panel.getAttribute("data-tool-panel") === state.activeToolTab;
      panel.hidden = !isMatch;
    });

    if (state.activeToolTab === "split") {
      recalcRoomSplit();
    }
  }

  function recalcBudgetPlanner() {
    const days = Math.max(1, Number(document.getElementById("bp-days")?.value || 1));
    const stayDaily = Math.max(0, Number(document.getElementById("bp-stay-cost")?.value || 0));
    const foodTransitDaily = Math.max(
      0,
      Number(document.getElementById("bp-food-transit-cost")?.value || 0)
    );
    const travelers = Math.max(1, Number(document.getElementById("bp-travelers")?.value || 1));

    const totalStay = days * stayDaily;
    const totalFoodTransit = days * foodTransitDaily;
    const totalTrip = totalStay + totalFoodTransit;
    const perPerson = totalTrip / travelers;
    const dailyAvg = totalTrip / days;
    const staySharePerPerson = totalStay / travelers;

    const totalOut = document.getElementById("bp-total-out");
    const perPersonOut = document.getElementById("bp-per-person-out");
    const dailyAvgOut = document.getElementById("bp-daily-avg-out");
    const stayShareOut = document.getElementById("bp-stay-share-out");

    if (totalOut) totalOut.innerHTML = formatINR(totalTrip);
    if (perPersonOut) perPersonOut.innerHTML = formatINR(perPerson);
    if (dailyAvgOut) dailyAvgOut.innerHTML = formatINR(dailyAvg) + "/day";
    if (stayShareOut) stayShareOut.innerHTML = formatINR(staySharePerPerson) + "/person";
  }

  function getTotalTrackedExpenses() {
    return state.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }

  function renderExpenses() {
    const listEl = document.getElementById("expense-list-items");
    const totalEl = document.getElementById("exp-total-spent-out");
    const breakdownEl = document.getElementById("exp-category-breakdown");

    const totalSpent = getTotalTrackedExpenses();
    if (totalEl) {
      totalEl.innerHTML = formatINR(totalSpent);
    }

    if (breakdownEl) {
      if (state.expenses.length === 0) {
        breakdownEl.textContent = "No expenses logged yet.";
      } else {
        const totalsByCat = {};
        state.expenses.forEach((exp) => {
          const cat = exp.category || "Other";
          totalsByCat[cat] = (totalsByCat[cat] || 0) + (Number(exp.amount) || 0);
        });
        breakdownEl.innerHTML = Object.entries(totalsByCat)
          .map(
            ([cat, amt]) =>
              '<span class="category-pill">' +
              escapeHtml(cat) +
              ": " +
              formatINR(amt) +
              "</span>"
          )
          .join("");
      }
    }

    if (listEl) {
      if (state.expenses.length === 0) {
        listEl.innerHTML =
          '<div class="bucket-item"><span class="bucket-item-title" style="color:#4B5563;">No expenses added yet. Add your first item above.</span></div>';
      } else {
        listEl.innerHTML = state.expenses
          .map(
            (exp) =>
              '<div class="bucket-item">' +
              '<div class="bucket-item-left">' +
              '<strong class="bucket-item-title">' +
              escapeHtml(exp.title) +
              "</strong>" +
              '<span style="font-size:0.82rem;color:#4B5563;">(' +
              escapeHtml(exp.category) +
              " &bull; Paid by " +
              escapeHtml(exp.paidBy) +
              ")</span>" +
              "</div>" +
              '<div style="display:flex;align-items:center;gap:10px;">' +
              "<strong>" +
              formatINR(exp.amount) +
              "</strong>" +
              '<button type="button" class="btn-remove-sm" data-delete-expense="' +
              escapeHtml(exp.id) +
              '">Delete</button>' +
              "</div></div>"
          )
          .join("");
      }
    }

    saveJson(STORAGE_KEYS.expenses, state.expenses);
    recalcRoomSplit();
  }

  function renderSplitMembersChips() {
    const chipsEl = document.getElementById("split-members-chips");
    if (!chipsEl) return;

    chipsEl.innerHTML = state.splitMembers
      .map(
        (name, index) =>
          '<span class="member-chip">' +
          "<span>" +
          escapeHtml(name) +
          "</span>" +
          (state.splitMembers.length > 1
            ? '<button type="button" class="member-remove-btn" data-remove-member="' +
              index +
              '" aria-label="Remove ' +
              escapeHtml(name) +
              '">&times;</button>'
            : "") +
          "</span>"
      )
      .join("");
  }

  function recalcRoomSplit() {
    renderSplitMembersChips();

    const rooms = Math.max(0, Number(document.getElementById("split-rooms")?.value || 0));
    const nights = Math.max(0, Number(document.getElementById("split-nights")?.value || 0));
    const rate = Math.max(0, Number(document.getElementById("split-room-rate")?.value || 0));
    const includeExp = document.getElementById("split-include-expenses")?.value === "yes";

    const roomTotal = rooms * nights * rate;
    const trackedTotal = includeExp ? getTotalTrackedExpenses() : 0;
    const combinedPool = roomTotal + trackedTotal;

    const members = state.splitMembers.length > 0 ? state.splitMembers : ["Member 1"];
    const count = members.length;
    const exactShare = combinedPool / count;

    const poolOut = document.getElementById("split-pool-out");
    const shareOut = document.getElementById("split-share-out");
    const settlementsOut = document.getElementById("split-settlements-out");

    if (poolOut) poolOut.innerHTML = formatINR(combinedPool);
    if (shareOut) shareOut.innerHTML = formatINR(exactShare);

    if (!settlementsOut) return;

    const paidMap = {};
    members.forEach((m) => {
      paidMap[m] = 0;
    });

    if (includeExp && state.expenses.length > 0) {
      state.expenses.forEach((exp) => {
        const payer = exp.paidBy && exp.paidBy.trim() ? exp.paidBy.trim() : members[0];
        if (!Object.prototype.hasOwnProperty.call(paidMap, payer)) {
          paidMap[payer] = 0;
        }
        paidMap[payer] += Number(exp.amount) || 0;
      });
    }

    const allParticipants = Object.keys(paidMap);
    const sharePerParticipant = combinedPool / Math.max(1, allParticipants.length);

    const debtors = [];
    const creditors = [];
    allParticipants.forEach((person) => {
      const diff = (paidMap[person] || 0) - sharePerParticipant;
      if (diff < -0.5) {
        debtors.push({ person, amount: Math.abs(diff) });
      } else if (diff > 0.5) {
        creditors.push({ person, amount: diff });
      }
    });

    if (debtors.length === 0 || creditors.length === 0) {
      settlementsOut.innerHTML =
        "<span>Everyone is even on " + formatINR(sharePerParticipant) + " per person.</span>";
      return;
    }

    const lines = [];
    let dIdx = 0;
    let cIdx = 0;
    while (dIdx < debtors.length && cIdx < creditors.length) {
      const d = debtors[dIdx];
      const c = creditors[cIdx];
      const settleAmt = Math.min(d.amount, c.amount);
      lines.push(
        "<div><strong>" +
          escapeHtml(d.person) +
          "</strong> owes <strong>" +
          escapeHtml(c.person) +
          "</strong> " +
          formatINR(settleAmt) +
          "</div>"
      );
      d.amount -= settleAmt;
      c.amount -= settleAmt;
      if (d.amount <= 0.5) dIdx += 1;
      if (c.amount <= 0.5) cIdx += 1;
    }

    settlementsOut.innerHTML = lines.join("");
    saveJson(STORAGE_KEYS.members, state.splitMembers);
  }

  function initMoneySuite() {
    document.querySelectorAll("[data-tool-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveToolTab(btn.getAttribute("data-tool-tab"));
      });
    });

    ["bp-days", "bp-stay-cost", "bp-food-transit-cost", "bp-travelers"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", recalcBudgetPlanner);
    });
    recalcBudgetPlanner();

    const expForm = document.getElementById("expense-form");
    if (expForm) {
      expForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = (document.getElementById("exp-title")?.value || "").trim();
        const category = document.getElementById("exp-category")?.value || "Other";
        const amount = Number(document.getElementById("exp-amount")?.value || 0);
        const paidBy = (document.getElementById("exp-paid-by")?.value || "").trim();

        if (!title || amount <= 0 || !paidBy) return;

        state.expenses.unshift({
          id: "exp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          title,
          category,
          amount,
          paidBy
        });
        expForm.reset();
        renderExpenses();
      });
    }

    document.addEventListener("click", (event) => {
      const delBtn = event.target.closest("[data-delete-expense]");
      if (delBtn) {
        const expId = delBtn.getAttribute("data-delete-expense");
        state.expenses = state.expenses.filter((item) => item.id !== expId);
        renderExpenses();
      }
    });

    renderExpenses();

    ["split-rooms", "split-nights", "split-room-rate", "split-include-expenses"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", recalcRoomSplit);
      document.getElementById(id)?.addEventListener("change", recalcRoomSplit);
    });

    const addMemberBtn = document.getElementById("split-add-member-btn");
    const memberInput = document.getElementById("split-member-name");
    if (addMemberBtn && memberInput) {
      addMemberBtn.addEventListener("click", () => {
        const name = memberInput.value.trim();
        if (!name) return;
        state.splitMembers.push(name);
        memberInput.value = "";
        recalcRoomSplit();
      });
    }

    document.addEventListener("click", (event) => {
      const remBtn = event.target.closest("[data-remove-member]");
      if (remBtn) {
        const idx = Number(remBtn.getAttribute("data-remove-member"));
        if (!Number.isNaN(idx) && state.splitMembers.length > 1) {
          state.splitMembers.splice(idx, 1);
          recalcRoomSplit();
        }
      }
    });

    recalcRoomSplit();
  }

  /* ========================================================================
     STANDALONE BUCKET LIST (ADD, CHECK OFF, REMOVE QUEUED STOPS)
     ======================================================================== */
  function renderBucketList() {
    const container = document.getElementById("bucket-items-list");
    if (!container) return;

    if (state.bucketItems.length === 0) {
      container.innerHTML =
        '<div class="bucket-item"><span class="bucket-item-title" style="color:#4B5563;">Your bucket list is empty. Add a stop above.</span></div>';
    } else {
      container.innerHTML = state.bucketItems
        .map(
          (item) =>
            '<div class="bucket-item' +
            (item.done ? " is-done" : "") +
            '">' +
            '<label class="bucket-item-left" style="cursor:pointer;">' +
            '<input type="checkbox" data-toggle-bucket="' +
            escapeHtml(item.id) +
            '"' +
            (item.done ? " checked" : "") +
            " />" +
            '<span class="bucket-item-title">' +
            escapeHtml(item.title) +
            "</span>" +
            "</label>" +
            '<button type="button" class="btn-remove-sm" data-remove-bucket="' +
            escapeHtml(item.id) +
            '">Remove</button>' +
            "</div>"
        )
        .join("");
    }

    saveJson(STORAGE_KEYS.bucket, state.bucketItems);
  }

  function initBucketList() {
    const form = document.getElementById("bucket-add-form");
    const input = document.getElementById("bucket-input");
    if (form && input) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = input.value.trim();
        if (!title) return;
        state.bucketItems.unshift({
          id: "b-" + Date.now(),
          title,
          done: false
        });
        input.value = "";
        renderBucketList();
      });
    }

    document.addEventListener("change", (event) => {
      const cb = event.target.closest("[data-toggle-bucket]");
      if (cb) {
        const id = cb.getAttribute("data-toggle-bucket");
        state.bucketItems = state.bucketItems.map((item) =>
          item.id === id ? { ...item, done: cb.checked } : item
        );
        renderBucketList();
      }
    });

    document.addEventListener("click", (event) => {
      const rem = event.target.closest("[data-remove-bucket]");
      if (rem) {
        const id = rem.getAttribute("data-remove-bucket");
        state.bucketItems = state.bucketItems.filter((item) => item.id !== id);
        renderBucketList();
      }
    });

    renderBucketList();
  }

  /* ========================================================================
     TRAVEL PARTNERS & CURATED TRIP PACKAGES
     ======================================================================== */
  function renderAffiliatePackages() {
    const grid = document.getElementById("affiliate-packages-grid");
    if (!grid) return;

    const packages = Array.isArray(window.AFFILIATE_PACKAGES) ? window.AFFILIATE_PACKAGES : [];
    const fallbackImg =
      (window.DEFAULT_IMAGES && window.DEFAULT_IMAGES.fallback) ||
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80";

    grid.innerHTML = packages
      .map((pkg) => {
        const imgSrc = pkg.image || fallbackImg;
        const highlightsHtml = (Array.isArray(pkg.highlights) ? pkg.highlights : [])
          .slice(0, 2)
          .map((h) => "<li>" + escapeHtml(h) + "</li>")
          .join("");

        return (
          '<article class="package-card">' +
          '<div class="package-media">' +
          '<img src="' +
          escapeHtml(imgSrc) +
          '" alt="' +
          escapeHtml(pkg.title) +
          '" loading="lazy" onerror="this.onerror=null;this.src=\'' +
          escapeHtml(fallbackImg) +
          '\';" />' +
          '<div class="package-badges">' +
          '<span class="package-badge">' +
          escapeHtml(pkg.partnerName) +
          "</span>" +
          '<span class="package-badge">' +
          escapeHtml(pkg.duration) +
          "</span>" +
          "</div></div>" +
          '<div class="package-body">' +
          '<span class="eyebrow" style="margin-bottom:4px;">' +
          escapeHtml(pkg.destination) +
          "</span>" +
          '<h3 class="package-title">' +
          escapeHtml(pkg.title) +
          "</h3>" +
          '<ul class="package-highlights">' +
          highlightsHtml +
          "</ul>" +
          '<div class="package-footer">' +
          '<div><span class="package-price-label">From</span><span class="package-price-val">' +
          escapeHtml(pkg.priceFrom) +
          "</span></div>" +
          '<a href="' +
          escapeHtml(pkg.affiliateUrl) +
          '" target="_blank" rel="sponsored noopener noreferrer" class="btn-accent">' +
          escapeHtml(pkg.ctaLabel || "Book Now") +
          "</a>" +
          "</div></div></article>"
        );
      })
      .join("");
  }

  /* ========================================================================
     RIGHT-SIDE SMOOTH SLIDE-OVER UNIVERSAL ROAM ASSISTANT DRAWER
     ======================================================================== */
  function initAiDrawer() {
    const drawer = document.getElementById("ai-assistant-drawer");
    const backdrop = document.getElementById("ai-drawer-backdrop");
    const closeBtn = document.getElementById("ai-drawer-close");
    const form = document.getElementById("ai-drawer-form");
    const input = document.getElementById("ai-drawer-input");
    const messagesEl = document.getElementById("ai-drawer-messages");

    if (!drawer || !backdrop) return;

    let closeTimer = null;

    function openDrawer() {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      drawer.hidden = false;
      backdrop.hidden = false;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          drawer.classList.add("is-open");
          backdrop.classList.add("is-open");
        });
      });
      setTimeout(() => {
        input?.focus();
      }, 160);
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        drawer.hidden = true;
        backdrop.hidden = true;
      }, 360);
    }

    document.addEventListener("click", (event) => {
      if (event.target.closest('[data-open-ai-drawer="true"]')) {
        event.preventDefault();
        openDrawer();
      }
    });

    closeBtn?.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !drawer.hidden) {
        closeDrawer();
      }
    });

    if (form && input && messagesEl) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;

        const userBubble = document.createElement("div");
        userBubble.className = "ai-msg ai-msg--user";
        userBubble.textContent = text;
        messagesEl.appendChild(userBubble);

        const matchedStop = ROUTE_STOPS.find((s) =>
          text.toLowerCase().includes(s.city.toLowerCase())
        );
        const replyText = matchedStop
          ? matchedStop.city +
            " (" +
            matchedStop.region +
            ", est. " +
            formatINR(matchedStop.dailyCost).replace("&#8377;", "₹") +
            "/day): " +
            matchedStop.note
          : "Our 5-stop route connects Agra, Delhi, Goa, Jaipur, and Rishikesh. Try asking about a specific city or use the Budget & Split tab below.";

        const botBubble = document.createElement("div");
        botBubble.className = "ai-msg ai-msg--bot";
        botBubble.textContent = replyText;
        messagesEl.appendChild(botBubble);

        input.value = "";
        messagesEl.scrollTop = messagesEl.scrollHeight;
      });
    }
  }

  /* ========================================================================
     CONTACT FORM WITH VALIDATION & MAILTO FALLBACK
     ======================================================================== */
  function initContactForm() {
    const form = document.getElementById("roam-contact-form");
    const statusEl = document.getElementById("contact-form-status");
    const mailtoLink = document.getElementById("contact-mailto-link");
    const contactEmail = window.CONTACT_EMAIL || "hello@universalroam.com";
    const wpEndpoint = window.WP_CONTACT_ENDPOINT || "/wp-json/universalroam/v1/contact";

    if (mailtoLink) {
      mailtoLink.href = "mailto:" + encodeURIComponent(contactEmail);
    }

    if (!form || !statusEl) return;

    function showStatus(msg, isError) {
      statusEl.hidden = false;
      statusEl.style.borderColor = isError ? "#DC2626" : "#E2E8F0";
      statusEl.style.color = isError ? "#991B1B" : "#14181F";
      statusEl.innerHTML = msg;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const name = (document.getElementById("contact-name")?.value || "").trim();
      const email = (document.getElementById("contact-email")?.value || "").trim();
      const subject = (document.getElementById("contact-subject")?.value || "").trim();
      const message = (document.getElementById("contact-message")?.value || "").trim();

      if (!name) {
        showStatus("Please enter your name.", true);
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus("Please enter a valid email address.", true);
        return;
      }
      if (!message) {
        showStatus("Please enter your message.", true);
        return;
      }

      const mailtoHref =
        "mailto:" +
        encodeURIComponent(contactEmail) +
        "?subject=" +
        encodeURIComponent(subject || "UniversalRoam Message from " + name) +
        "&body=" +
        encodeURIComponent("Name: " + name + "\nEmail: " + email + "\n\n" + message);

      if (mailtoLink) {
        mailtoLink.href = mailtoHref;
      }

      try {
        const res = await fetch(wpEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, subject, message })
        });
        if (res.ok) {
          form.reset();
          showStatus(
            "Message sent. Thank you, " +
              escapeHtml(name) +
              "—or email directly at " +
              '<a href="' +
              mailtoHref +
              '" style="color:#D97736;text-decoration:underline;">' +
              escapeHtml(contactEmail) +
              "</a>.",
            false
          );
          return;
        }
      } catch (_err) {
        // Fallback confirmation handled below when WP endpoint is not reachable locally
      }

      showStatus(
        "Form validated for " +
          escapeHtml(name) +
          ". To send directly from this device, open " +
          '<a href="' +
          mailtoHref +
          '" style="color:#D97736;text-decoration:underline;">mailto:' +
          escapeHtml(contactEmail) +
          "</a>.",
        false
      );
    });
  }

  function boot() {
    initRouteMap();
    initMoneySuite();
    initBucketList();
    renderAffiliatePackages();
    initAiDrawer();
    initContactForm();
    syncWordPressPosts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();