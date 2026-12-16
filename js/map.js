/* ==========================================================================
   UNIVERSALROAM.COM — ROUTE PATH & RIDGE MAP (js/map.js)
   Reference style: curved dashed trail, stop markers & labels, ridge silhouette
   Theme: #06141B | #11212D | #253745 | #4A5C6A | #9BA8AB | #CCD0CF
   ========================================================================== */

(function () {
  const canvas = document.getElementById('roam-canvas-map');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const routeStops = [
    {
      id: 'patan-stepwells',
      day: 'Stop 1',
      title: 'Patan Stepwells & Lanes',
      location: 'Patan, Gujarat',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • HERITAGE',
      dailyCost: 1600,
      nx: 0.11,
      ny: 0.68,
      excerpt: 'Morning trail through carved stone stepwells, old lanes, and craft pockets.',
      note: 'Start around 7:00 AM for calm light and cooler lanes; keep an easy half-day buffer.'
    },
    {
      id: 'mumbai-seafront',
      day: 'Stop 2',
      title: 'South Mumbai Seafront',
      location: 'Mumbai, Maharashtra',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • COASTAL WALK',
      dailyCost: 2600,
      nx: 0.29,
      ny: 0.25,
      excerpt: 'Coastal breeze, historic streets, and practical local transit pacing.',
      note: 'Use rail/metro for longer hops and plan coastal walks closer to evening.'
    },
    {
      id: 'matheran-ridge',
      day: 'Stop 3',
      title: 'Matheran Monsoon Ridge',
      location: 'Matheran, Maharashtra',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • HILLS & TRAILS',
      dailyCost: 2200,
      nx: 0.47,
      ny: 0.54,
      excerpt: 'Vehicle-free ridge walks, forest shade, and misty valley viewpoints.',
      note: 'Wear good-grip shoes and carry a light layer for mist and sudden showers.'
    },
    {
      id: 'saputara-trail',
      day: 'Stop 4',
      title: 'Saputara Plateau & Trails',
      location: 'Dang, Gujarat',
      category: 'bucket-list',
      categoryLabel: 'BUCKET LIST • HIGHLAND ROUTE',
      dailyCost: 2000,
      nx: 0.68,
      ny: 0.34,
      excerpt: 'Queued plateau route with forest overlooks and relaxed weekend pacing.',
      note: 'Great for a 2–3 day weekend loop with early morning viewpoint walks.'
    },
    {
      id: 'kutch-salt-trail',
      day: 'Stop 5',
      title: 'Kutch Horizon & Craft Loop',
      location: 'Kutch, Gujarat',
      category: 'bucket-list',
      categoryLabel: 'BUCKET LIST • OPEN HORIZON',
      dailyCost: 2400,
      nx: 0.87,
      ny: 0.44,
      excerpt: 'Wide salt horizons, village craft stops, and open sunset views.',
      note: 'Plan fuel, water, and stay bookings ahead during peak travel windows.'
    }
  ];

  let activeFilter = 'all';
  let selectedStopId = routeStops[0].id;
  let pinHitboxes = [];

  const inspectorCategory = document.getElementById('inspector-category');
  const inspectorTitle = document.getElementById('inspector-title');
  const inspectorLocation = document.getElementById('inspector-location');
  const inspectorExcerpt = document.getElementById('inspector-excerpt');
  const inspectorBlogLink = document.getElementById('inspector-blog-link');
  const inspectorBudgetBtn = document.getElementById('inspector-budget-btn');
  const timelineStrip = document.getElementById('route-timeline-strip');
  const storyReaderBox = document.getElementById('story-reader-box');
  const storyReaderTitle = document.getElementById('story-reader-title');
  const storyReaderMeta = document.getElementById('story-reader-meta');
  const storyReaderBody = document.getElementById('story-reader-body');
  const closeStoryReaderBtn = document.getElementById('close-story-reader');

  function getVisibleStops() {
    if (activeFilter === 'all') return routeStops;
    return routeStops.filter((stop) => stop.category === activeFilter);
  }

  function getSelectedStop() {
    const visible = getVisibleStops();
    return visible.find((s) => s.id === selectedStopId) || visible[0] || routeStops[0];
  }

  function updateInspector() {
    const stop = getSelectedStop();
    if (!stop) return;
    selectedStopId = stop.id;

    if (inspectorCategory) inspectorCategory.textContent = `${stop.day} • ${stop.categoryLabel}`;
    if (inspectorTitle) inspectorTitle.textContent = stop.title;
    if (inspectorLocation) inspectorLocation.textContent = `${stop.location} • Est. ₹${stop.dailyCost.toLocaleString('en-IN')}/day`;
    if (inspectorExcerpt) inspectorExcerpt.textContent = stop.excerpt;

    renderTimelineStrip();
    drawRouteMap();
  }

  function renderTimelineStrip() {
    if (!timelineStrip) return;
    const visible = getVisibleStops();
    timelineStrip.innerHTML = '';

    visible.forEach((stop) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `route-stop-btn${stop.id === selectedStopId ? ' is-active' : ''}`;
      btn.innerHTML = `
        <span class="eyebrow" style="margin-bottom:4px;">${stop.day} • ${stop.location}</span>
        <div class="heading-md" style="font-size:1rem;">${stop.title}</div>
        <div class="meta-text" style="margin-top:4px;">₹${stop.dailyCost.toLocaleString('en-IN')} / day</div>
      `;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        updateInspector();
      });
      timelineStrip.appendChild(btn);
    });
  }

  function drawRidgeLayer(width, height, peaks, fillColor) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(0, height);
    peaks.forEach(([px, py]) => {
      ctx.lineTo(width * px, height * py);
    });
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  function drawRouteMap() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width || canvas.parentElement.clientWidth || 720);
    const height = 360;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dark slate backdrop matching reference #1000068160_3.jpg in theme palette
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#06141B');
    bgGrad.addColorStop(0.65, '#11212D');
    bgGrad.addColorStop(1, '#182A38');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Layered mountain ridge silhouettes at bottom
    drawRidgeLayer(width, height, [
      [0.0, 0.86],
      [0.12, 0.72],
      [0.24, 0.81],
      [0.38, 0.66],
      [0.52, 0.78],
      [0.69, 0.63],
      [0.84, 0.75],
      [1.0, 0.68]
    ], '#182A38');

    drawRidgeLayer(width, height, [
      [0.0, 0.92],
      [0.16, 0.80],
      [0.31, 0.88],
      [0.48, 0.74],
      [0.63, 0.85],
      [0.79, 0.72],
      [1.0, 0.81]
    ], '#253745');

    drawRidgeLayer(width, height, [
      [0.0, 0.97],
      [0.2, 0.89],
      [0.42, 0.94],
      [0.67, 0.86],
      [0.88, 0.93],
      [1.0, 0.88]
    ], '#06141B');

    const visible = getVisibleStops();
    if (!visible.length) return;

    const points = visible.map((stop) => ({
      stop,
      x: width * stop.nx,
      y: height * stop.ny
    }));

    // Curved dashed trail connecting stops
    if (points.length > 1) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#9BA8AB';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midX = (prev.x + curr.x) / 2;
        const arcLift = (i % 2 === 1 ? -1 : 1) * 24;
        const cp1x = midX;
        const cp1y = prev.y + arcLift;
        const cp2x = midX;
        const cp2y = curr.y + arcLift;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, curr.x, curr.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Stop nodes and labels
    pinHitboxes = [];
    points.forEach((pt, idx) => {
      const isSelected = pt.stop.id === selectedStopId;

      if (isSelected) {
        ctx.fillStyle = 'rgba(204, 208, 207, 0.16)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isSelected ? '#CCD0CF' : '#4A5C6A';
      ctx.strokeStyle = '#CCD0CF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isSelected ? 6.5 : 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label above or below point so text stays clean
      const placeAbove = pt.y > height * 0.45;
      const alignRight = pt.x > width * 0.80;
      const textX = alignRight ? pt.x - 8 : pt.x + 8;
      const line1Y = placeAbove ? pt.y - 24 : pt.y + 18;
      const line2Y = line1Y + 14;

      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.font = '700 11px "Space Grotesk", sans-serif';
      ctx.fillStyle = isSelected ? '#CCD0CF' : '#9BA8AB';
      ctx.fillText(`${pt.stop.day} (${idx + 1})`, textX, line1Y);

      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isSelected ? '#CCD0CF' : 'rgba(204, 208, 207, 0.78)';
      ctx.fillText(pt.stop.title, textX, line2Y);

      pinHitboxes.push({ stopId: pt.stop.id, x: pt.x, y: pt.y, r: 22 });
    });
  }

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    const hit = pinHitboxes.find((box) => {
      const dx = clickX - box.x;
      const dy = clickY - box.y;
      return Math.hypot(dx, dy) <= box.r;
    });

    if (hit) {
      selectedStopId = hit.stopId;
      updateInspector();
    }
  });

  document.querySelectorAll('[data-map-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-map-filter]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeFilter = btn.getAttribute('data-map-filter') || 'all';
      updateInspector();
    });
  });

  if (inspectorBlogLink) {
    inspectorBlogLink.addEventListener('click', () => {
      const stop = getSelectedStop();
      if (!stop || !storyReaderBox) return;
      storyReaderTitle.textContent = stop.title;
      storyReaderMeta.textContent = `${stop.day} • ${stop.location}`;
      storyReaderBody.textContent = stop.note;
      storyReaderBox.hidden = false;
    });
  }

  if (closeStoryReaderBtn && storyReaderBox) {
    closeStoryReaderBtn.addEventListener('click', () => {
      storyReaderBox.hidden = true;
    });
  }

  if (inspectorBudgetBtn) {
    inspectorBudgetBtn.addEventListener('click', () => {
      const stop = getSelectedStop();
      const dailyInput = document.getElementById('calc-daily-cost');
      if (stop && dailyInput) {
        dailyInput.value = stop.dailyCost;
        dailyInput.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('money-suite')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  window.addEventListener('resize', drawRouteMap);
  updateInspector();
})();