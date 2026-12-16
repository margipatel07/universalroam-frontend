/* ==========================================================================
   UNIVERSALROAM.COM — THEME-MATCHED INTERACTIVE ROUTE MAP (js/map.js)
   ========================================================================== */

(function () {
  const CANVAS_ID = 'roam-canvas-map';
  const DATA_URL = 'data/dataplaces.json';

  const FALLBACK_PLACES = [
    {
      id: 'patan-heritage',
      title: 'Patan Stepwells & Heritage Walk',
      location: 'Patan, Gujarat',
      country: 'India',
      lat: 23.8493,
      lng: 72.1166,
      status: 'published',
      category: 'Heritage',
      excerpt: 'Morning routes through stepwells, craft lanes, and quiet heritage corners.',
      estDailyBudgetInr: 1600
    }
  ];

  let placesData = [];
  let activeFilter = 'all';
  let selectedPlace = null;
  let pinHitboxes = [];

  const els = {
    category: document.getElementById('inspector-category'),
    title: document.getElementById('inspector-title'),
    location: document.getElementById('inspector-location'),
    excerpt: document.getElementById('inspector-excerpt'),
    noteBtn: document.getElementById('inspector-blog-link'),
    budgetBtn: document.getElementById('inspector-budget-btn'),
    filterButtons: document.querySelectorAll('[data-map-filter]'),
    storyBox: document.getElementById('story-reader-box'),
    storyTitle: document.getElementById('story-reader-title'),
    storyMeta: document.getElementById('story-reader-meta'),
    storyBody: document.getElementById('story-reader-body'),
    storyClose: document.getElementById('close-story-reader')
  };

  function getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      bg: styles.getPropertyValue('--map-bg').trim() || '#0B1A24',
      grid: styles.getPropertyValue('--map-grid').trim() || 'rgba(155,168,171,0.12)',
      land: styles.getPropertyValue('--map-land').trim() || '#1A2B38',
      stroke: styles.getPropertyValue('--map-stroke').trim() || '#4A5C6A',
      text: styles.getPropertyValue('--text-primary').trim() || '#CCD0CF',
      muted: styles.getPropertyValue('--text-muted').trim() || '#9BA8AB',
      accent: styles.getPropertyValue('--accent-primary').trim() || '#CCD0CF'
    };
  }

  function updateInspector(place) {
    if (!place) return;
    selectedPlace = place;

    if (els.category) {
      const badge = place.status === 'published' ? 'PUBLISHED GUIDE' : 'BUCKET LIST';
      els.category.textContent = `${badge} • ${place.category || 'ROUTE'}`;
    }
    if (els.title) els.title.textContent = place.title;
    if (els.location) els.location.textContent = `${place.location}${place.country ? `, ${place.country}` : ''}`;
    if (els.excerpt) els.excerpt.textContent = place.excerpt;
  }

  function projectCoords(lat, lng, width, height) {
    // Focused projection over India & nearby routes so pins sit cleanly
    const minLng = 67, maxLng = 92;
    const minLat = 7, maxLat = 36;
    const x = ((lng - minLng) / (maxLng - minLng)) * (width - 90) + 45;
    const y = height - (((lat - minLat) / (maxLat - minLat)) * (height - 80) + 40);
    return { x, y };
  }

  function drawMap() {
    const canvas = document.getElementById(CANVAS_ID);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, rect.width || 680);
    const h = Math.max(280, rect.height || 360);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const c = getThemeColors();
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    for (let x = 36; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 36; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Minimalist stylized landmass card silhouette
    ctx.fillStyle = c.land;
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 24, w - 48, h - 48, 16);
    ctx.fill();
    ctx.stroke();

    const filtered = placesData.filter((item) => activeFilter === 'all' || item.status === activeFilter);
    pinHitboxes = [];

    const points = filtered
      .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => ({ place: p, ...projectCoords(p.lat, p.lng, w, h) }));

    // Connecting route line between stops
    if (points.length > 1) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    points.forEach((pt) => {
      const isSelected = selectedPlace && selectedPlace.id === pt.place.id;
      const radius = isSelected ? 10 : 7.5;

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = c.grid;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = pt.place.status === 'published' ? c.accent : c.land;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isSelected ? c.text : c.stroke;
      ctx.stroke();

      const cityLabel = (pt.place.location || '').split(',')[0];
      ctx.fillStyle = isSelected ? c.text : c.muted;
      ctx.font = isSelected ? '600 12px "Plus Jakarta Sans", sans-serif' : '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cityLabel, pt.x + 13, pt.y + 4);

      pinHitboxes.push({ place: pt.place, x: pt.x, y: pt.y, r: 16 });
    });

    if (points.length > 0 && !selectedPlace) {
      updateInspector(points[0].place);
      drawMap();
    }
  }

  async function loadPlaces() {
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      const json = await res.json();
      placesData = Array.isArray(json) && json.length ? json : FALLBACK_PLACES;
    } catch (_) {
      placesData = FALLBACK_PLACES;
    }
    const firstMatch = placesData.find((p) => activeFilter === 'all' || p.status === activeFilter);
    if (firstMatch) updateInspector(firstMatch);
    drawMap();
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadPlaces();

    const canvas = document.getElementById(CANVAS_ID);
    if (canvas) {
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const hit = pinHitboxes.find((b) => Math.hypot(b.x - x, b.y - y) <= b.r);
        if (hit) {
          updateInspector(hit.place);
          drawMap();
        }
      });
    }

    els.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-map-filter') || 'all';
        els.filterButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const firstMatch = placesData.find((p) => activeFilter === 'all' || p.status === activeFilter);
        selectedPlace = firstMatch || null;
        if (firstMatch) updateInspector(firstMatch);
        drawMap();
      });
    });

    if (els.noteBtn && els.storyBox) {
      els.noteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!selectedPlace) return;
        if (els.storyTitle) els.storyTitle.textContent = selectedPlace.title;
        if (els.storyMeta) {
          els.storyMeta.textContent = `${selectedPlace.location} • ${selectedPlace.category || 'Route'} • Est. ₹${selectedPlace.estDailyBudgetInr || 2000}/day`;
        }
        if (els.storyBody) {
          els.storyBody.textContent = `${selectedPlace.excerpt} Ready to expand into a full editorial post on universalroam.com whenever you publish the route guide.`;
        }
        els.storyBox.hidden = false;
        els.storyBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    if (els.storyClose && els.storyBox) {
      els.storyClose.addEventListener('click', () => { els.storyBox.hidden = true; });
    }

    if (els.budgetBtn) {
      els.budgetBtn.addEventListener('click', () => {
        if (!selectedPlace || !selectedPlace.estDailyBudgetInr) return;
        const dailyInput = document.getElementById('calc-daily-cost');
        if (dailyInput) {
          dailyInput.value = selectedPlace.estDailyBudgetInr;
          dailyInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        document.getElementById('money-suite')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Redraw map when theme changes or window resizes
    window.addEventListener('resize', drawMap);
    window.addEventListener('universalroam:themechange', drawMap);
  });
})();