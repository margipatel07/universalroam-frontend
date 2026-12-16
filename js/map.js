/* ==========================================================================
   UNIVERSALROAM.COM — INTERACTIVE BLOG & DESTINATION MAP (js/map.js)
   ========================================================================== */

(function () {
  const MAP_CONTAINER_ID = 'roam-blog-map';
  const DATA_URL = 'data/dataplaces.json';
  const OSM_TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  const FALLBACK_PLACES = [
    {
      id: 'patan-rani-ki-vav-heritage',
      title: 'Patan Stepwells, Patola Craft & Heritage Walk',
      location: 'Patan, Gujarat',
      country: 'India',
      lat: 23.8493,
      lng: 72.1166,
      status: 'published',
      category: 'Heritage',
      blogUrl: 'https://universalroam.com/patan-heritage-stepwell-guide/',
      excerpt:
        'Carved stone architecture, traditional weaving traditions, and unhurried morning routes in North Gujarat.',
      storyNote:
        'Start early in the morning before crowds build up. Keep extra time for slow walks through old lanes and local craft workshops.',
      estDailyBudgetInr: 1600
    }
  ];

  let mapInstance = null;
  let markerLayer = null;
  let placesData = [];
  let activeFilter = 'all';
  let selectedPlace = null;

  const els = {
    category: document.getElementById('inspector-category'),
    title: document.getElementById('inspector-title'),
    location: document.getElementById('inspector-location'),
    excerpt: document.getElementById('inspector-excerpt'),
    blogLink: document.getElementById('inspector-blog-link'),
    budgetBtn: document.getElementById('inspector-budget-btn'),
    filterButtons: document.querySelectorAll('[data-map-filter]'),
    storyBox: document.getElementById('story-reader-box'),
    storyTitle: document.getElementById('story-reader-title'),
    storyMeta: document.getElementById('story-reader-meta'),
    storyBody: document.getElementById('story-reader-body'),
    storyClose: document.getElementById('close-story-reader')
  };

  function openStoryReader(place) {
    if (!place || !els.storyBox) return;

    if (els.storyTitle) els.storyTitle.textContent = place.title;
    if (els.storyMeta) {
      els.storyMeta.textContent = `${place.location} • ${place.category || 'Travel Note'} • Est. ₹${
        place.estDailyBudgetInr || 2000
      }/day`;
    }
    if (els.storyBody) {
      const extraNote =
        place.storyNote ||
        'Field note draft ready for universalroam.com. Once the live post URL is published, you can link it directly here without 404 errors.';
      els.storyBody.textContent = `${place.excerpt} ${extraNote}`;
    }

    els.storyBox.hidden = false;
    els.storyBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function updateInspector(place) {
    if (!place) return;
    selectedPlace = place;

    if (els.category) {
      const badge = place.status === 'published' ? 'PUBLISHED GUIDE' : 'BUCKET LIST';
      els.category.textContent = `${badge} • ${place.category || 'ROUTE'}`;
    }
    if (els.title) els.title.textContent = place.title;
    if (els.location) {
      els.location.textContent = `${place.location}${place.country ? `, ${place.country}` : ''}`;
    }
    if (els.excerpt) els.excerpt.textContent = place.excerpt;

    if (els.blogLink) {
      els.blogLink.setAttribute('href', '#story-reader-box');
      els.blogLink.removeAttribute('target');
      els.blogLink.removeAttribute('rel');
      els.blogLink.textContent = 'Read Route Note';
    }
  }

  function renderMarkers() {
    if (!mapInstance || !markerLayer) return;
    markerLayer.clearLayers();

    const filtered = placesData.filter((item) => {
      if (activeFilter === 'all') return true;
      return item.status === activeFilter;
    });

    const bounds = [];

    filtered.forEach((place) => {
      if (typeof place.lat !== 'number' || typeof place.lng !== 'number') return;

      const isPublished = place.status === 'published';
      const marker = L.circleMarker([place.lat, place.lng], {
        radius: isPublished ? 8 : 7,
        color: '#CCD0CF',
        weight: 2,
        fillColor: isPublished ? '#4A5C6A' : '#11212D',
        fillOpacity: 0.95
      });

      marker.bindTooltip(`${place.location} — ${place.title}`, {
        direction: 'top',
        offset: [0, -6]
      });

      marker.on('click', () => {
        updateInspector(place);
        mapInstance.panTo([place.lat, place.lng], { animate: true });
      });

      marker.addTo(markerLayer);
      bounds.push([place.lat, place.lng]);
    });

    if (filtered.length > 0) {
      updateInspector(filtered[0]);
    }

    if (bounds.length > 1) {
      mapInstance.fitBounds(bounds, { padding: [36, 36], maxZoom: 6 });
    } else if (bounds.length === 1) {
      mapInstance.setView(bounds[0], 6);
    }
  }

  function initLeafletMap() {
    const container = document.getElementById(MAP_CONTAINER_ID);
    if (!container || typeof L === 'undefined' || mapInstance) return;

    mapInstance = L.map(MAP_CONTAINER_ID, {
      center: [22.5, 75.5],
      zoom: 5,
      scrollWheelZoom: false
    });

    L.tileLayer(OSM_TILES_URL, {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapInstance);

    const tilePane = mapInstance.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = 'invert(92%) hue-rotate(180deg) brightness(86%) contrast(94%)';
    }

    markerLayer = L.layerGroup().addTo(mapInstance);
    renderMarkers();
  }

  async function loadPlacesAndInit() {
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load dataplaces.json');
      const json = await res.json();
      placesData = Array.isArray(json) && json.length ? json : FALLBACK_PLACES;
    } catch (_) {
      placesData = FALLBACK_PLACES;
    }

    initLeafletMap();
  }

  function bindControls() {
    els.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-map-filter') || 'all';
        els.filterButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderMarkers();
      });
    });

    if (els.blogLink) {
      els.blogLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (selectedPlace) {
          openStoryReader(selectedPlace);
        }
      });
    }

    if (els.storyClose && els.storyBox) {
      els.storyClose.addEventListener('click', () => {
        els.storyBox.hidden = true;
      });
    }

    if (els.budgetBtn) {
      els.budgetBtn.addEventListener('click', () => {
        if (!selectedPlace || !selectedPlace.estDailyBudgetInr) return;
        const dailyInput = document.getElementById('calc-daily-cost');
        if (dailyInput) {
          dailyInput.value = selectedPlace.estDailyBudgetInr;
          dailyInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const suiteEl = document.getElementById('money-suite');
        if (suiteEl) suiteEl.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindControls();
    const mapSection = document.getElementById('roam-map');

    if ('IntersectionObserver' in window && mapSection) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              loadPlacesAndInit();
              observer.disconnect();
            }
          });
        },
        { rootMargin: '160px' }
      );
      observer.observe(mapSection);
    } else {
      loadPlacesAndInit();
    }
  });
})();