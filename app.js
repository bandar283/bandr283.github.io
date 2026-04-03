const providersSeed = [
  { id: 'gemini', name: 'Gemini API', model: 'gemini-2.5-pro' },
  { id: 'claude', name: 'Claude API (Paid)', model: 'claude-sonnet-4' },
  { id: 'openrouter', name: 'OpenRouter (Free Models)', model: 'mistral-small-free' }
];

const mockNews = [
  {
    id: 1,
    title: 'جهة تنظيمية أمريكية تعلن إطارًا جديدًا لإفصاحات منصات الأصول الرقمية',
    source: 'Crypto Regulation Desk',
    publishedHoursAgo: 3,
    reliability: 92,
    engagement: 75,
    momentum: 80,
    url: '#'
  },
  {
    id: 2,
    title: 'شبكة Layer-2 تطلق تحديثًا يقلل رسوم المعاملات بنسبة كبيرة',
    source: 'Blockchain Tech Daily',
    publishedHoursAgo: 6,
    reliability: 87,
    engagement: 84,
    momentum: 79,
    url: '#'
  },
  {
    id: 3,
    title: 'منصة تداول كبرى تضيف أزواجًا جديدة لعملات بديلة مع سيولة افتتاحية قوية',
    source: 'Exchange Watch',
    publishedHoursAgo: 1,
    reliability: 85,
    engagement: 90,
    momentum: 93,
    url: '#'
  }
];

const state = {
  selectedNews: null,
  providerConfig: loadProviderState()
};

const providersContainer = document.getElementById('providers');
const newsList = document.getElementById('newsList');
const selectedNewsInput = document.getElementById('selectedNews');
const outputText = document.getElementById('outputText');
const copyBtn = document.getElementById('copyBtn');

renderProviders();

function loadProviderState() {
  const stored = localStorage.getItem('crypto_studio_providers');
  if (!stored) return {};
  try {
    return JSON.parse(stored);
  } catch {
    return {};
  }
}

function renderProviders() {
  providersContainer.innerHTML = '';

  providersSeed.forEach((provider) => {
    const saved = state.providerConfig[provider.id] || {};
    const card = document.createElement('div');
    card.className = 'provider';

    card.innerHTML = `
      <h3>${provider.name}</h3>
      <label>API Key
        <input type="password" data-field="key" data-provider="${provider.id}" value="${saved.key || ''}" placeholder="أدخل المفتاح" />
      </label>
      <label>Model
        <input type="text" data-field="model" data-provider="${provider.id}" value="${saved.model || provider.model}" />
      </label>
      <button data-action="test" data-provider="${provider.id}">فحص الاتصال</button>
      <div class="status" id="status-${provider.id}">${saved.statusMessage || 'لم يتم الفحص بعد'}</div>
    `;

    providersContainer.appendChild(card);
  });
}

providersContainer.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="test"]');
  if (!button) return;

  const providerId = button.dataset.provider;
  const keyInput = document.querySelector(`input[data-field="key"][data-provider="${providerId}"]`);
  const modelInput = document.querySelector(`input[data-field="model"][data-provider="${providerId}"]`);
  const statusElement = document.getElementById(`status-${providerId}`);

  const key = keyInput.value.trim();
  const model = modelInput.value.trim();
  const ok = key.length > 8;

  state.providerConfig[providerId] = {
    key,
    model,
    status: ok ? 'success' : 'error',
    statusMessage: ok ? '✅ تم الاتصال بنجاح (وضع تجريبي محلي).' : '❌ فشل الاتصال: تحقق من المفتاح.'
  };

  statusElement.textContent = state.providerConfig[providerId].statusMessage;
  statusElement.className = `status ${ok ? 'success' : 'error'}`;
});

document.getElementById('saveProviders').addEventListener('click', () => {
  document.querySelectorAll('input[data-field="key"]').forEach((input) => {
    const providerId = input.dataset.provider;
    const modelInput = document.querySelector(`input[data-field="model"][data-provider="${providerId}"]`);
    const previous = state.providerConfig[providerId] || {};

    state.providerConfig[providerId] = {
      ...previous,
      key: input.value.trim(),
      model: modelInput.value.trim()
    };
  });

  localStorage.setItem('crypto_studio_providers', JSON.stringify(state.providerConfig));
  alert('تم حفظ إعدادات المزودات محليًا.');
});

document.getElementById('fetchNews').addEventListener('click', () => {
  const hours = Number(document.getElementById('timeWindow').value);
  const sortBy = document.getElementById('sortBy').value;

  const items = mockNews
    .filter((n) => n.publishedHoursAgo <= hours)
    .map((item) => {
      const freshness = Math.max(0, 100 - item.publishedHoursAgo * 8);
      const score = Math.round(
        0.35 * freshness +
        0.3 * item.reliability +
        0.2 * item.engagement +
        0.15 * item.momentum
      );

      return { ...item, freshness, score };
    })
    .sort((a, b) => b[sortBy] - a[sortBy]);

  renderNews(items);
});

function renderNews(items) {
  if (!items.length) {
    newsList.className = 'news-list empty';
    newsList.textContent = 'لا توجد أخبار مطابقة للفلتر المحدد.';
    return;
  }

  newsList.className = 'news-list';
  newsList.innerHTML = '';

  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'news-item';
    card.innerHTML = `
      <div class="news-item-header">
        <strong>${item.title}</strong>
        <button data-action="select-news" data-id="${item.id}">اختيار</button>
      </div>
      <div class="badges">
        <span class="badge">المصدر: ${item.source}</span>
        <span class="badge">قبل ${item.publishedHoursAgo} ساعة</span>
        <span class="badge">التفاعل: ${item.engagement}</span>
        <span class="badge">الموثوقية: ${item.reliability}</span>
        <span class="badge">الزخم: ${item.momentum}</span>
        <span class="badge">النتيجة: ${item.score}</span>
      </div>
    `;
    newsList.appendChild(card);
  });

  newsList.querySelectorAll('button[data-action="select-news"]').forEach((button) => {
    button.addEventListener('click', () => {
      const selected = items.find((i) => i.id === Number(button.dataset.id));
      if (!selected) return;
      state.selectedNews = selected;
      selectedNewsInput.value = selected.title;
      outputText.value = '';
      copyBtn.disabled = true;
    });
  });
}

function buildOutput() {
  if (!state.selectedNews) return 'يرجى اختيار خبر أولاً.';

  const outputType = document.getElementById('outputType').value;
  const style = document.getElementById('style').value;
  const tone = document.getElementById('tone').value;
  const length = document.getElementById('length').value;

  const toggles = {
    shortenX: document.getElementById('shortenX').checked,
    addHook: document.getElementById('addHook').checked,
    addEmoji: document.getElementById('addEmoji').checked,
    addHashtags: document.getElementById('addHashtags').checked,
    addCta: document.getElementById('addCta').checked
  };

  const intro = toggles.addHook ? '📌 تحديث يستحق المتابعة:' : 'تحديث خبري:';
  const emoji = toggles.addEmoji ? ' 🔍' : '';
  const cta = toggles.addCta ? '\nما رأيك بتأثير هذا التطور على السوق اليوم؟' : '';
  const hashtags = toggles.addHashtags ? '\n#كريبتو #بلوكشين #CryptoNews' : '';

  let base = `${intro} ${state.selectedNews.title}${emoji}\n`;
  base += `المصدر: ${state.selectedNews.source}.\n`;
  base += `نوع المخرج: ${outputType} | الأسلوب: ${style} | النبرة: ${tone} | الطول: ${length}.\n`;
  base += 'تم الحفاظ على جوهر الخبر دون إضافة معلومات غير مؤكدة.';

  if (outputType === 'ثريد') {
    base = `${intro}\n1) ${state.selectedNews.title}\n2) الخبر يعكس زخمًا بمؤشر ${state.selectedNews.momentum}.\n3) الموثوقية الحالية للمصدر ${state.selectedNews.reliability}/100.\n4) المتابعة مطلوبة خلال الساعات القادمة.\n5) الخلاصة: الخبر مهم لكن بدون تهويل.`;
  }

  if (toggles.shortenX) {
    base = base.slice(0, 260);
  }

  return `${base}${cta}${hashtags}`;
}

document.getElementById('generateBtn').addEventListener('click', () => {
  outputText.value = buildOutput();
  copyBtn.disabled = !outputText.value.trim();
});

copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(outputText.value);
  copyBtn.textContent = 'تم النسخ ✅';
  setTimeout(() => {
    copyBtn.textContent = 'نسخ';
  }, 1200);
});
