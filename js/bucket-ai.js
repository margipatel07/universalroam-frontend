/* ==========================================================================
   UNIVERSALROAM.COM — BUCKET LIST & AI ASSISTANT DRAWER (js/bucket-ai.js)
   ========================================================================== */

(function () {
  const BUCKET_KEY = 'universalroam_bucket_v1';
  const DEFAULT_BUCKET = [
    'Spiti Valley monsoon-safe window planning',
    'Kutch white desert winter evening walk',
    'Udaipur slow lakefront & old lanes'
  ];

  const els = {
    bucketInput: document.getElementById('bucket-place-input'),
    addBucketBtn: document.getElementById('add-bucket-btn'),
    bucketList: document.getElementById('bucket-list-items'),
    drawer: document.getElementById('ai-drawer'),
    openDrawerBtn: document.getElementById('open-ai-drawer'),
    closeDrawerBtn: document.getElementById('close-ai-drawer'),
    aiForm: document.getElementById('ai-form'),
    aiInput: document.getElementById('ai-input'),
    aiMessages: document.getElementById('ai-messages')
  };

  let bucketItems = [];

  function loadBucket() {
    try {
      const raw = localStorage.getItem(BUCKET_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          bucketItems = parsed;
          return;
        }
      }
      bucketItems = [...DEFAULT_BUCKET];
    } catch (_) {
      bucketItems = [...DEFAULT_BUCKET];
    }
  }

  function saveBucket() {
    try {
      localStorage.setItem(BUCKET_KEY, JSON.stringify(bucketItems));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function renderBucket() {
    if (!els.bucketList) return;
    els.bucketList.innerHTML = '';

    if (bucketItems.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'item-row meta-text';
      empty.textContent = 'Your bucket list is empty. Add a destination above.';
      els.bucketList.appendChild(empty);
      return;
    }

    bucketItems.forEach((place, idx) => {
      const li = document.createElement('li');
      li.className = 'item-row';

      const text = document.createElement('span');
      text.textContent = place;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-ghost btn-sm';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        bucketItems.splice(idx, 1);
        saveBucket();
        renderBucket();
      });

      li.appendChild(text);
      li.appendChild(removeBtn);
      els.bucketList.appendChild(li);
    });
  }

  function handleAddBucket() {
    const val = (els.bucketInput?.value || '').trim();
    if (!val) return;
    bucketItems.unshift(val);
    saveBucket();
    renderBucket();
    if (els.bucketInput) els.bucketInput.value = '';
  }

  function setDrawerOpen(isOpen) {
    if (!els.drawer) return;
    els.drawer.classList.toggle('is-open', Boolean(isOpen));
    if (isOpen && els.aiInput) {
      setTimeout(() => els.aiInput.focus(), 120);
    }
  }

  function appendAiMessage(text, role) {
    if (!els.aiMessages) return;
    const div = document.createElement('div');
    div.className = `ai-msg ai-msg--${role === 'user' ? 'user' : 'assistant'}`;
    div.textContent = text;
    els.aiMessages.appendChild(div);
    els.aiMessages.scrollTop = els.aiMessages.scrollHeight;
  }

  function buildAssistantReply(promptText) {
    const q = promptText.toLowerCase();

    if (q.includes('budget') || q.includes('cost') || q.includes('money') || q.includes('split')) {
      return 'Use the Budget & Split section above: enter days, daily cost, and transit buffer to see total and per-person ₹, or switch to Room / Group Split to divide shared bills evenly.';
    }
    if (q.includes('map') || q.includes('pin') || q.includes('blog') || q.includes('place')) {
      return 'Click any pin on the Roam Map to inspect the destination summary and jump straight to its blog story on universalroam.com.';
    }
    if (q.includes('bucket') || q.includes('list') || q.includes('plan')) {
      return 'Save upcoming stops in the Bucket List section—they stay stored in your browser so you can refine routes anytime.';
    }
    return `For "${promptText}", start by checking pins on the Roam Map for route context, then test a 3-to-5 day cost estimate in the Budget Calculator.`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadBucket();
    renderBucket();

    if (els.addBucketBtn) {
      els.addBucketBtn.addEventListener('click', handleAddBucket);
    }
    if (els.bucketInput) {
      els.bucketInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleAddBucket();
        }
      });
    }

    if (els.openDrawerBtn) {
      els.openDrawerBtn.addEventListener('click', () => setDrawerOpen(true));
    }
    if (els.closeDrawerBtn) {
      els.closeDrawerBtn.addEventListener('click', () => setDrawerOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    });

    if (els.aiForm && els.aiInput) {
      els.aiForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = els.aiInput.value.trim();
        if (!text) return;
        appendAiMessage(text, 'user');
        els.aiInput.value = '';
        const reply = buildAssistantReply(text);
        setTimeout(() => appendAiMessage(reply, 'assistant'), 180);
      });
    }
  });
})();