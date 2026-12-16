/* ==========================================================================
   UNIVERSALROAM.COM — INTERACTIVE BLOG & DESTINATION MAP (js/map.js)
   ========================================================================== */

(function () {
  const MAP_CONTAINER_ID = 'roam-blog-map';
  const DATA_URL = 'data/dataplaces.json';
  const DARK_TILES_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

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
      excerpt: 'Carved stone architecture, traditional weaving traditions, and unhurried morning routes in North Gujarat.',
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
    filterButtons: document.querySelectorAll('[data-map-filter]')
  };

  function updateInspector(place) {
    if (!place) return;
    selectedPlace = place;

    if (els.category) {
      const badge = place.status === 'published' ? 'PUBLISHED BLOG' : 'BUCKET LIST';
      els.category.textContent = `${badge} • ${place.category || 'ROUTE'}`;
    }
    if (els.title) els.title.textContent = place.title;
    if (els.location) els.location.textContent = `${place.location}, ${place.country || ''}`.trim();
    if (els.excerpt) els.excerpt.textContent = place.excerpt;

    if (els.blogLink) {
      els.blogLink.href = place.blogUrl || '#roam-map';
      els.blogLink.textContent =
        place.status === 'published' ? 'Open Blog Story' : 'View Route Note';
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
        color: isPublished ? '#CCD0CF' : '#9BA8AB',
        weight: 2,
        fillColor: isPublished ? '#253745' : '#11212D',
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

    L.tileLayer(DARK_TILES_URL, {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(mapInstance);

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