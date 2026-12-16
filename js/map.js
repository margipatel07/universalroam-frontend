/* ==========================================================================
   UNIVERSALROAM.COM — EDITORIAL GEOGRAPHIC ROUTE MAP (js/map.js)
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
      excerpt: 'Quiet morning routes through stepwells, craft lanes, and heritage architecture.',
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
    routeStrip: document.getElementById('route-timeline-strip'),
    storyBox: document.getElementById('story-reader-box'),
    storyTitle: document.getElementById('story-reader-title'),
    storyMeta: document.getElementById('story-reader-meta'),
    storyBody: document.getElementById('story-reader-body'),
    storyClose: document.getElementById('close-story-reader')
  };

  function getThemeColors() {
    const s = getComputedStyle(document.documentElement);
    return {
      bg: s.getPropertyValue('--map-bg').trim() || '#0B1A24',
      grid: s.getPropertyValue('--map-grid').trim() || 'rgba(155,168,171,0.12)',
      land: s.getPropertyValue('--map-land').trim() || '#172A38',
      stroke: s.getPropertyValue('--map-land-stroke').trim() || '#4A5C6A',
      route: s.getPropertyValue('--map-route').trim() || '#9BA8AB',
      text: s.getPropertyValue('--text-primary').trim() || '#CCD0CF',
      muted: s.getPropertyValue('--text-muted').trim() || '#9BA8AB',
      accent: s.getPropertyValue('--accent-primary').trim() || '#CCD0CF',
      contrast: s.getPropertyValue('--accent-contrast').trim() || '#06141B'
    };
  }

  function projectCoords(lat, lng, w, h) {
    const minLng = 67.5, maxLng = 92.5;
    const minLat = 7.5, maxLat = 35.5;
    const x = ((lng - minLng) / (maxLng - minLng)) * (w - 110) + 55;
    const y = h - (((lat - minLat) / (maxLat - minLat)) * (h - 90) + 45);
    return { x, y };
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

    if (els.routeStrip) {
      els.routeStrip.querySelectorAll('.route-stop-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-place-id') === place.id);
      });
    }
  }

  function renderRouteStrip(filtered) {
    if (!els.routeStrip) return;
    els.routeStrip.innerHTML = '';

    filtered.forEach((place, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `route-stop-btn ${selectedPlace && selectedPlace.id === place.id ? 'is-active' : ''}`;
      btn.setAttribute('data-place-id', place.id);
      btn.innerHTML = `
        <span class="eyebrow" style="margin-bottom: 4px;">STOP 0${idx + 1} • ${place.status === 'published' ? 'GUIDE' : 'BUCKET'}</span>
        <div class="heading-md" style="font-size: 1rem;">${place.location}</div>
        <div class="meta-text" style="margin-top: 2px;">${place.title}</div>
      `;
      btn.addEventListener('click', () => {
        updateInspector(place);
        drawMap();
      });
      els.routeStrip.appendChild(btn);
    });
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

    // Latitude / Longitude graticule lines
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 40; y < h; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Geographic Peninsula & Northern Ridge Outline
    const geoPoints = [
      [27.5, 68.5], [24.2, 69.2], [22.8, 70.2], [20.9, 70.4],
      [21.7, 72.6], [19.0, 72.8], [15.3, 73.8], [11.5, 75.5],
      [8.2, 77.5], [10.3, 79.8], [15.8, 80.5], [19.8, 86.0],
      [22.0, 88.2], [25.5, 89.5], [27.8, 88.5], [30.8, 79.2],
      [34.2, 75.8], [32.2, 74.0]
    ].map(([lat, lng]) => projectCoords(lat, lng, w, h));

    ctx.fillStyle = c.land;
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    geoPoints.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle elevation contour lines inside landmass
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(w * 0.43, h * 0.46, w * 0.14, h * 0.16, -0.2, 0, Math.PI * 2);
    ctx.stroke();

    const filtered = placesData.filter((item) => activeFilter === 'all' || item.status === activeFilter);
    renderRouteStrip(filtered);
    pinHitboxes = [];

    const points = filtered
      .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => ({ place: p, ...projectCoords(p.lat, p.lng, w, h) }));

    // Route curve connecting stops
    if (points.length > 1) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = c.route;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    points.forEach((pt, idx) => {
      const isSelected = selectedPlace && selectedPlace.id === pt.place.id;
      const radius = isSelected ? 11 : 8.5;

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = c.grid;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? c.accent : c.land;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isSelected ? c.text : c.route;
      ctx.stroke();

      ctx.fillStyle = isSelected ? c.contrast : c.text;
      ctx.font = '700 10px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), pt.x, pt.y + 3.5);

      ctx.textAlign = 'left';
      const label = (pt.place.location || '').split(',')[0];
      ctx.fillStyle = isSelected ? c.text : c.muted;
      ctx.font = isSelected ? '600 12px "Plus Jakarta Sans", sans-serif' : '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, pt.x + 14, pt.y + 4);

      pinHitboxes.push({ place: pt.place, x: pt.x, y: pt.y, r: 17 });
    });
  }

  async function loadPlaces() {
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      const json = await res.json();
      placesData = Array.isArray(json) && json.length ? json : FALLBACK_PLACES;
    } catch (_) {
      placesData = FALLBACK_PLACES;
    }
    const first = placesData.find((p) => activeFilter === 'all' || p.status === activeFilter);
    if (first) updateInspector(first);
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
        const first = placesData.find((p) => activeFilter === 'all' || p.status === activeFilter);
        selectedPlace = first || null;
        if (first) updateInspector(first);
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

    window.addEventListener('resize', drawMap);
    window.addEventListener('universalroam:themechange', drawMap);
  });
})();