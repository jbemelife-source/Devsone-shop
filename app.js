// app.js
const PRODUCTS_URL = 'products.json';

// If your prices in products.json are already in NGN, leave conversionRate = 1.
// If your products are in USD and you want to display NGN, set conversionRate = <USD-to-NGN-rate>.
// Example: conversionRate = 1200; // 1 USD = 1200 NGN (replace with current rate)
const conversionRate = 1;

const CURRENCY_LOCALE = 'en-NG';
const CURRENCY_CODE = 'NGN';

// State
let products = [];
let filtered = [];
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');

const els = {
    grid: document.getElementById('product-grid'),
    loading: document.getElementById('loading'),
    search: document.getElementById('search'),
    clearSearch: document.getElementById('clear-search'),
    sort: document.getElementById('sort'),
    cartBtn: document.getElementById('cart-btn'),
    cartCount: document.getElementById('cart-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartItems: document.getElementById('cart-items'),
    cartTotal: document.getElementById('cart-total'),
    closeCart: document.getElementById('close-cart'),
    filtersBtn: document.getElementById('filters-btn'),
    sidebar: document.getElementById('sidebar'),
    applyFilters: document.getElementById('apply-filters'),
    clearFilters: document.getElementById('clear-filters'),
    filterFree: document.getElementById('filter-free-shipping'),
    filterDiscount: document.getElementById('filter-discount'),
    priceMin: document.getElementById('price-min'),
    priceMax: document.getElementById('price-max'),
    quickview: document.getElementById('quickview'),
    quickviewBody: document.getElementById('quickview-body'),
    closeQuickview: document.getElementById('close-quickview'),
    bannerShop: document.getElementById('shop-now'),
    shopNow: document.getElementById('shop-now'),
    loadingIndicator: document.getElementById('loading'),
};

// Utilities
function money(v) {
    const converted = v * conversionRate;
    return new Intl.NumberFormat(CURRENCY_LOCALE, {
        style: 'currency',
        currency: CURRENCY_CODE,
        maximumFractionDigits: 2
    }).format(converted);
}

function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); updateCartUI(); }
function saveFav() { localStorage.setItem('favorites', JSON.stringify(favorites)); renderGrid(); updateFavUI(); }

function updateCartUI() {
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    els.cartTotal.textContent = money(total);
    const quantity = cart.reduce((s, i) => s + i.qty, 0);
    els.cartCount.textContent = quantity;
    // render items
    els.cartItems.innerHTML = '';
    if (cart.length === 0) {
        els.cartItems.innerHTML = '<div style="padding:12px;color:#6b7280">Your cart is empty.</div>';
        return;
    }
    for (const item of cart) {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
      <img src="${item.image}" alt="${escapeHtml(item.title)}"/>
      <div style="flex:1">
        <div style="font-weight:600">${escapeHtml(item.title)}</div>
        <div style="color:var(--muted);font-size:13px">${item.qty} × ${money(item.price)}</div>
      </div>
      <div style="text-align:right">
        <button data-id="${item.id}" class="btn ghost cart-remove">Remove</button>
      </div>
    `;
        els.cartItems.appendChild(div);
    }

    // attach remove handlers
    els.cartItems.querySelectorAll('.cart-remove').forEach(b => {
        b.addEventListener('click', e => {
            const id = b.getAttribute('data-id');
            cart = cart.filter(i => i.id !== id);
            saveCart();
        });
    });
}

function updateFavUI() {
    // Could update any UI that shows favorites count — simple for now.
}

// escape helper
function escapeHtml(s) { return (s + '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Fetch and initialize
async function init() {
    try {
        const res = await fetch(PRODUCTS_URL);
        products = await res.json();
        filtered = [...products];
        els.loadingIndicator.style.display = 'none';
        renderGrid();
        updateCartUI();
    } catch (err) {
        els.loadingIndicator.textContent = 'Failed to load products';
        console.error(err);
    }
}

function renderGrid() {
    els.grid.innerHTML = '';
    if (filtered.length === 0) {
        els.grid.innerHTML = `<div style="padding:24px;color:var(--muted)">No products found.</div>`;
        return;
    }
    const fragment = document.createDocumentFragment();
    for (const p of filtered) {
        const card = document.createElement('article');
        card.className = 'card';
        const isFav = favorites.includes(p.id);
        const saved = isFav ? '♥' : '♡';
        const badge = p.discount ? `<div class="badge">${p.discount}% OFF</div>` : '';
        card.innerHTML = `
      <div class="card-media">
        ${badge}
        <button class="fav" data-id="${p.id}" title="Favorite">${saved}</button>
        <img data-src="${p.image}" alt="${escapeHtml(p.title)}" class="lazy" />
      </div>
      <div class="card-body">
        <div class="title">${escapeHtml(p.title)}</div>
        <div class="meta">
          <div class="rating">⭐ ${p.rating.toFixed(1)} (${p.reviews})</div>
          <div class="ship">${p.free_shipping ? 'Free ship' : ''}</div>
        </div>
        <div class="price-row">
          <div>
            <div class="price">${money(p.price)}</div>
            ${p.original_price ? `<div class="old-price">${money(p.original_price)}</div>` : ''}
          </div>
        </div>
        <div class="add">
          <button class="btn btn-sm quickview" data-id="${p.id}">Quick view</button>
          <button class="btn btn-sm primary add-to-cart" data-id="${p.id}">Add</button>
        </div>
      </div>
    `;
        fragment.appendChild(card);
    }
    els.grid.appendChild(fragment);

    // lazy load images
    const lazyImgs = document.querySelectorAll('img.lazy');
    const io = new IntersectionObserver((entries, obs) => {
        for (const e of entries) {
            if (e.isIntersecting) {
                const img = e.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                obs.unobserve(img);
            }
        }
    }, { rootMargin: '200px' });
    lazyImgs.forEach(img => io.observe(img));

    // attach handlers
    document.querySelectorAll('.add-to-cart').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const p = products.find(x => x.id === id);
            if (!p) return;
            const existing = cart.find(i => i.id === id);
            if (existing) existing.qty += 1;
            else cart.push({ id: p.id, title: p.title, price: p.price, image: p.image, qty: 1 });
            saveCart();
        });
    });
    document.querySelectorAll('.fav').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            if (favorites.includes(id)) favorites = favorites.filter(x => x !== id);
            else favorites.push(id);
            saveFav();
        });
    });
    document.querySelectorAll('.quickview').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            openQuickView(id);
        });
    });
}

function openQuickView(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    els.quickviewBody.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div>
        <img src="${p.image}" alt="${escapeHtml(p.title)}" style="width:100%;border-radius:8px"/>
      </div>
      <div>
        <h3 style="margin-top:0">${escapeHtml(p.title)}</h3>
        <div style="color:var(--muted)">⭐ ${p.rating.toFixed(1)} • ${p.reviews} reviews</div>
        <div style="margin:12px 0"><strong style="font-size:20px">${money(p.price)}</strong> ${p.original_price ? `<span style="color:var(--muted);text-decoration:line-through;margin-left:8px">${money(p.original_price)}</span>` : ''}</div>
        <p style="color:var(--muted)">${escapeHtml(p.description || '')}</p>
        <div style="display:flex;gap:8px;margin-top:14px">
          <button class="btn primary quick-add" data-id="${p.id}">Add to cart</button>
          <button class="btn ghost" id="view-details">View details</button>
        </div>
      </div>
    </div>
  `;
    els.quickview.setAttribute('aria-hidden', 'false');
    // attach add
    els.quickview.querySelectorAll('.quick-add').forEach(b => {
        b.addEventListener('click', () => {
            const id = b.getAttribute('data-id');
            const item = products.find(x => x.id === id);
            const existing = cart.find(i => i.id === id);
            if (existing) existing.qty++;
            else cart.push({ id: item.id, title: item.title, price: item.price, image: item.image, qty: 1 });
            saveCart();
        });
    });
}

els.closeQuickview.addEventListener('click', () => els.quickview.setAttribute('aria-hidden', 'true'));
els.quickview.addEventListener('click', (e) => { if (e.target === els.quickview) els.quickview.setAttribute('aria-hidden', 'true'); });

// Search & Sort
let searchTimer = null;
els.search.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    els.clearSearch.style.display = q ? 'block' : 'none';
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applyFiltersAndSearch(), 250);
});
els.clearSearch.addEventListener('click', () => { els.search.value = ''; els.clearSearch.style.display = 'none'; applyFiltersAndSearch(); });

els.sort.addEventListener('change', () => { applyFiltersAndSearch(); });

// Filters
els.filtersBtn.addEventListener('click', () => {
    // toggle sidebar visibility on small screens
    if (window.innerWidth < 900) {
        els.sidebar.style.display = els.sidebar.style.display === 'block' ? '' : 'block';
        return;
    }
    // on desktop nothing special (sidebar always visible)
});

els.applyFilters.addEventListener('click', () => applyFiltersAndSearch());
els.clearFilters.addEventListener('click', () => {
    els.filterFree.checked = false;
    els.filterDiscount.checked = false;
    els.priceMin.value = '';
    els.priceMax.value = '';
    applyFiltersAndSearch();
});

function applyFiltersAndSearch() {
    const q = els.search.value.trim().toLowerCase();
    const sort = els.sort.value;
    filtered = products.filter(p => {
        if (q) {
            const inTitle = p.title.toLowerCase().includes(q);
            const inTags = (p.tags || []).join(' ').toLowerCase().includes(q);
            if (!(inTitle || inTags)) return false;
        }
        if (els.filterFree.checked && !p.free_shipping) return false;
        if (els.filterDiscount.checked && !p.discount) return false;
        const min = parseFloat(els.priceMin.value);
        const max = parseFloat(els.priceMax.value);
        if (!isNaN(min) && p.price < min) return false;
        if (!isNaN(max) && p.price > max) return false;
        return true;
    });

    // sorting
    if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating);
    else if (sort === 'new') filtered.sort((a, b) => (b.added_at || 0) - (a.added_at || 0));
    else filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

    renderGrid();
}

// Cart drawer handlers
els.cartBtn.addEventListener('click', () => { els.cartDrawer.setAttribute('aria-hidden', 'false'); });
els.closeCart.addEventListener('click', () => { els.cartDrawer.setAttribute('aria-hidden', 'true'); });
document.getElementById('checkout').addEventListener('click', () => { alert('Checkout is a demo — implement payment gateway to complete purchase.'); });

// banner shop now
els.shopNow.addEventListener('click', () => {
    window.scrollTo({ top: els.grid.offsetTop - 80, behavior: 'smooth' });
    els.sort.value = 'featured';
    applyFiltersAndSearch();
});

// keyboard escape to close quickview or cart
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        els.quickview.setAttribute('aria-hidden', 'true');
        els.cartDrawer.setAttribute('aria-hidden', 'true');
    }
});

// initialization
init();