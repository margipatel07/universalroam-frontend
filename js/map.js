/* ==========================================================================
   UNIVERSALROAM.COM — INTERACTIVE ROUTE MAP (js/map.js)
   Transparent canvas over charcoal #16191D + subtle atmospheric photo (0.25)
   Active accent: #D97736 (warm amber) | Clean non-overlapping stop labels
   ========================================================================== */

(function () {
  const canvas = document.getElementById('roam-canvas-map');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const routeStops = [
    {
      id: 'patan-stepwells',
      day: 'Stop 1',
      title: 'Patan Stepwells',
      location: 'Patan, Gujarat',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • HERITAGE',
      dailyCost: 1600,
      nx: 0.10,
      ny: 0.64,
      labelPos: 'top',
      align: 'left',
      excerpt: 'Morning trail through carved stone stepwells, old lanes, and craft pockets.',
      note: 'Start around 7:00 AM for calm light and cooler lanes; keep an easy half-day buffer.'
    },
    {
      id: 'mumbai-seafront',
      day: 'Stop 2',
      title: 'Mumbai Seafront',
      location: 'Mumbai, Maharashtra',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • COASTAL WALK',
      dailyCost: 2600,
      nx: 0.27,
      ny: 0.24,
      labelPos: 'top',
      align: 'left',
      excerpt: 'Coastal breeze, historic streets, and practical local transit pacing.',
      note: 'Use rail/metro for longer hops and plan coastal walks closer to evening.'
    },
    {
      id: 'matheran-ridge',
      day: 'Stop 3',
      title: 'Matheran Ridge',
      location: 'Matheran, Maharashtra',
      category: 'published',
      categoryLabel: 'PUBLISHED STORY • HILLS & TRAILS',
      dailyCost: 2200,
      nx: 0.45,
      ny: 0.58,
      labelPos: 'bottom',
      align: 'left',
      excerpt: 'Vehicle-free ridge walks, forest shade, and misty valley viewpoints.',
      note: 'Wear good-grip shoes and carry a light layer for mist and sudden showers.'
    },
    {
      id: 'saputara-trail',
      day: 'Stop 4',
      title: 'Saputara Plateau',
      location: 'Dang, Gujarat',
      category: 'bucket-list',
      categoryLabel: 'BUCKET LIST • HIGHLAND ROUTE',
      dailyCost: 2000,
      nx: 0.66,
      ny: 0.26,
      labelPos: 'top',
      align: 'left',
      excerpt: 'Queued plateau route with forest overlooks and relaxed weekend pacing.',
      note: 'Great for a 2–3 day weekend loop with early morning viewpoint walks.'
    },
    {
      id: 'kutch-salt-trail',
      day: 'Stop 5',
      title: 'Kutch Horizon',
      location: 'Kutch, Gujarat',
      category: 'bucket-list',
      categoryLabel: 'BUCKET LIST • OPEN HORIZON',
      dailyCost: 2400,
      nx: 0.89,
      ny: 0.54,
      labelPos: 'bottom',
      align: 'right',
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
        <div class="heading-md" style="font-size:1rem;color:#FFFFFF;">${stop.title}</div>
        <div class="meta-text" style="margin-top:4px;">₹${stop.dailyCost.toLocaleString('en-IN')} / day</div>
      `;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        updateInspector();
      });
      timelineStrip.appendChild(btn);
    });
  }

  function drawRouteMap() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width || canvas.parentElement.clientWidth || 720);
    const height = 360;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear transparently so the #16191D charcoal section and 0.25 opacity photo show through
    ctx.clearRect(0, 0, width, height);

    // Subtle faint coordinate dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let gx = 40; gx < width; gx += 60) {
      for (let gy = 40; gy < height; gy += 60) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const visible = getVisibleStops();
    if (!visible.length) return;

    const points = visible.map((stop) => ({
      stop,
      x: width * stop.nx,
      y: height * stop.ny
    }));

    // Curved dashed route trail
    if (points.length > 1) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midX = (prev.x + curr.x) / 2;
        const arcLift = (i % 2 === 1 ? -1 : 1) * 22;
        ctx.bezierCurveTo(midX, prev.y + arcLift, midX, curr.y + arcLift, curr.x, curr.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Stop dots & non-overlapping labels
    pinHitboxes = [];
    points.forEach((pt, idx) => {
      const isSelected = pt.stop.id === selectedStopId;

      if (isSelected) {
        ctx.fillStyle = 'rgba(217, 119, 54, 0.28)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isSelected ? '#D97736' : '#16191D';
      ctx.strokeStyle = isSelected ? '#FFFFFF' : '#D97736';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isSelected ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const alignRight = pt.stop.align === 'right';
      const placeAbove = pt.stop.labelPos === 'top';
      const textX = alignRight ? pt.x - 12 : pt.x + 10;
      const line1Y = placeAbove ? pt.y - 26 : pt.y + 20;
      const line2Y = line1Y + 15;

      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.font = '700 11px "Space Grotesk", sans-serif';
      ctx.fillStyle = isSelected ? '#FDBA74' : 'rgba(255, 255, 255, 0.72)';
      ctx.fillText(`${pt.stop.day} (${idx + 1})`, textX, line1Y);

      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pt.stop.title, textX, line2Y);

      pinHitboxes.push({ stopId: pt.stop.id, x: pt.x, y: pt.y, r: 24 });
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