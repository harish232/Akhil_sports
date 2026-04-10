// ===== PRODUCTS MANAGEMENT =====

let currentFilter = 'All';
let productSearch = '';
let reviewsData = {}; // { productId: [{user, rating, text, date}] }
let wishlist = []; // Store liked products
let currentMaxPrice = 5000;
let currentDisplayCount = 8;

// Load reviews and wishlist from storage
function loadProductData() {
  const savedR = Storage.get('reviewsData');
  if (savedR) reviewsData = savedR;
  const savedW = Storage.get('wishlist');
  if (savedW) wishlist = savedW;
}

// Render single product card
function renderProductCard(p) {
  const avgRating = _getAvgRating(p.id);
  const stars = _starsHTML(avgRating);
  const reviewCount = (reviewsData[p.id] || []).length;
  const imgHTML = (p.imgs && p.imgs.length > 0)
    ? `<img src="${p.imgs[0]}" alt="${p.name}" loading="lazy"/>`
    : `<div class="no-img-placeholder">No Image</div>`;
    
  const isLiked = wishlist.includes(p.id);
  const likeBtn = `<button class="wishlist-btn ${isLiked ? 'active' : ''}" onclick="toggleWishlist(event, ${p.id}, this)"><i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>`;

  return `<div class="prod-card" onclick="showProductModal(${p.id})">
    <div class="prod-img" style="cursor:pointer">${imgHTML}${p.badge ? `<span class="badge ${p.badge}" style="z-index:2">${p.badge.toUpperCase()}</span>` : ''}
      ${likeBtn}
    </div>
    <div class="prod-info">
      <div class="prod-name" style="cursor:pointer">${p.name}</div>
      <div class="prod-sub">${p.sub}</div>
      ${reviewCount > 0 ? `<div class="prod-rating">${stars}<span class="rating-count">(${reviewCount})</span></div>` : ''}
      <div class="prod-price">₹${p.price.toLocaleString('en-IN')}${p.old ? `<span class="prod-old">₹${p.old.toLocaleString('en-IN')}</span>` : ''}</div>
      <button class="add-cart-btn" onclick="event.stopPropagation(); addToCart(${p.id}, this)">Add to Cart</button>
    </div>
  </div>`;
}

// Toggle Wishlist (Like button)
function toggleWishlist(e, id, btn) {
  e.stopPropagation(); // Prevent opening product modal
  const idx = wishlist.indexOf(id);
  if (idx >= 0) {
    wishlist.splice(idx, 1);
    btn.classList.remove('active');
    btn.innerHTML = '<i class="fa-regular fa-heart"></i>';
    showToastMsg('Removed from Wishlist', '<i class="fa-solid fa-heart-crack"></i>');
  } else {
    wishlist.push(id);
    btn.classList.add('active');
    btn.innerHTML = '<i class="fa-solid fa-heart"></i>';
    showToastMsg('Added to Wishlist!', '<i class="fa-solid fa-heart" style="color:var(--red)"></i>');
  }
  Storage.save('wishlist', wishlist);
  
  // If the user is on the dashboard, update the wishlist view dynamically
  if (typeof renderCustomerWishlist === 'function') {
    renderCustomerWishlist();
  }
}

// Render home page products (featured only)
function renderHomeProducts() {
  const el = document.getElementById('home-products');
  if (el) el.innerHTML = products.filter(p => p.badge).slice(0, 4).map(renderProductCard).join('');
}

// Render shop products with filter and search
function renderShopProducts() {
  const searchWords = productSearch.split(/\s+/).filter(Boolean);
  const filtered = products.filter(p => {
    const matchesCategory = currentFilter === 'All' ? true : p.cat === currentFilter;
    const matchesPrice = p.price <= currentMaxPrice;
    const text = `${p.name} ${p.sub} ${p.cat}`.toLowerCase();
    const matchesSearch = !searchWords.length || searchWords.every(word => text.includes(word));
    return matchesCategory && matchesPrice && matchesSearch;
  });

  const sortVal = document.getElementById('shop-sort') ? document.getElementById('shop-sort').value : 'featured';
  if (sortVal === 'price-low') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortVal === 'price-high') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortVal === 'rating') {
    filtered.sort((a, b) => _getAvgRating(b.id) - _getAvgRating(a.id));
  }

  const shopEl = document.getElementById('shop-products');
  const loadMoreEl = document.getElementById('load-more-container');
  if (!shopEl) return;

  if (filtered.length === 0) {
    // ── Empty state UI ──
    const query = productSearch || currentFilter;
    shopEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon" style="color:var(--gray);font-size:40px;margin-bottom:16px"><i class="fa-solid fa-magnifying-glass"></i></div>
        <div class="empty-state-title">No results for "${query}"</div>
        <div class="empty-state-sub">Try a different keyword or browse all categories</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px">
          <button class="btn-red" style="padding:10px 22px;font-size:13px" onclick="setFilter('All',null);document.getElementById('shop-search').value='';productSearch=''">Browse All</button>
          ${['Cricket','Football','Badminton'].map(c => `<button class="filt-btn" onclick="setFilter('${c}',this)">${c}</button>`).join('')}
        </div>
      </div>`;
    if (loadMoreEl) loadMoreEl.innerHTML = '';
    return;
  }

  const displayed = filtered.slice(0, currentDisplayCount);
  shopEl.innerHTML = displayed.map(renderProductCard).join('');

  if (loadMoreEl) {
    if (filtered.length > currentDisplayCount) {
      loadMoreEl.innerHTML = `<button class="btn-load-more" onclick="loadMoreProducts()">Load More</button>`;
    } else {
      loadMoreEl.innerHTML = '';
    }
  }
}

// Handle Price Filter
function updatePriceFilter(val) {
  currentMaxPrice = parseInt(val);
  document.getElementById('price-val').textContent = '₹' + currentMaxPrice.toLocaleString('en-IN');
  currentDisplayCount = 8; // Reset display count on filter change
  renderShopProducts();
}

// Handle Load More
function loadMoreProducts() {
  currentDisplayCount += 8;
  renderShopProducts();
}

// Set product filter
function setFilter(cat, btn) {
  currentFilter = cat;
  productSearch = '';
  const searchInput = document.getElementById('shop-search');
  if (searchInput) searchInput.value = '';
  document.querySelectorAll('.filt-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  currentDisplayCount = 8;
  renderShopProducts();
}

// Handle search input in shop
function searchShopProducts() {
  const input = document.getElementById('shop-search');
  productSearch = input ? input.value.trim().toLowerCase() : '';
  document.querySelectorAll('.filt-btn').forEach(b => b.classList.remove('active'));
  currentDisplayCount = 8;
  renderShopProducts();
}

// Filter and navigate to shop
function filterShop(cat) {
  currentFilter = cat;
  productSearch = '';
  const searchInput = document.getElementById('shop-search');
  if (searchInput) searchInput.value = '';
  goTo('shop');
  setTimeout(() => {
    document.querySelectorAll('.filt-btn').forEach(b => {
      b.classList.toggle('active', b.textContent.replace(/[^\w]/g, '').toLowerCase() === cat.toLowerCase());
    });
    currentDisplayCount = 8;
    renderShopProducts();
  }, 50);
}

function showProductModal(id) {
  const p = products.find(x => x.id === id);
  const content = document.getElementById('product-modal-content');
  if (!p || !content) return;
  content.innerHTML = productModalHTML(p);
  const modal = document.getElementById('product-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }
}

function closeProductModal(e) {
  if (e && e.target !== document.querySelector('#product-modal > .modal-overlay')) return;
  const modal = document.getElementById('product-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
  }
}

function productModalHTML(p) {
  const description = p.desc || `High-quality ${p.cat.toLowerCase()} gear designed for comfort, durability, and performance.`;
  const features = p.features || ['Premium material', 'Lightweight construction', 'Excellent grip', 'Perfect for daily practice'];
  const reviews = reviewsData[p.id] || [];
  const avg = _getAvgRating(p.id);

  const mainImg = (p.imgs && p.imgs.length) ? p.imgs[0] : '';
  const imgHtml = mainImg ? `<img id="modal-main-img" src="${mainImg}" alt="${p.name}"/>` : '<div class="no-img-placeholder">No Image</div>';
  
  let galleryHtml = '';
  if (p.imgs && p.imgs.length > 1) {
    galleryHtml = `<div class="modal-gallery">` +
      p.imgs.map((src, i) => `<div class="modal-thumb ${i===0 ? 'active' : ''}" onclick="swapModalImg('${src}', this)"><img src="${src}"/></div>`).join('') +
      `</div>`;
  }

  // Related/Similar Products logic
  const related = products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  let relatedHtml = '';
  if (related.length > 0) {
    relatedHtml = `
      <div style="margin-top: 32px; border-top: 1px solid var(--border); padding-top: 24px;">
        <h4 style="font-family:'Barlow Condensed',sans-serif; font-size:18px; text-transform:uppercase; letter-spacing:1px; margin-bottom:16px;">Similar Products</h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:16px;">
          ${related.map(r => `
            <div onclick="event.stopPropagation(); showProductModal(${r.id})" style="border:1px solid var(--border); border-radius:8px; overflow:hidden; cursor:pointer; transition:all 0.2s;" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 8px 16px rgba(0,0,0,0.08)'" onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='none'">
              <div style="height:120px; background:#f7f5f2; display:flex; align-items:center; justify-content:center;">
                ${r.imgs && r.imgs.length ? `<img src="${r.imgs[0]}" style="width:100%; height:100%; object-fit:cover;"/>` : '<div style="font-size:10px; color:var(--gray);">No Image</div>'}
              </div>
              <div style="padding:10px;">
                <div style="font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${r.name}</div>
                <div style="font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; margin-top:4px;">₹${r.price.toLocaleString('en-IN')}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>`;
  }

  return `
    <div class="modal-product-title">${p.name}</div>
    ${p.badge ? `<div class="product-detail-badge">${p.badge.toUpperCase()}</div>` : ''}
    <div class="modal-grid">
      <div class="detail-img-wrap">
        <div class="detail-img">${imgHtml}</div>
        ${galleryHtml}
      </div>
      <div class="detail-meta">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="detail-price">₹${p.price.toLocaleString('en-IN')}${p.old ? `<span class="prod-old">₹${p.old.toLocaleString('en-IN')}</span>` : ''}</div>
          <button onclick="shareProduct('${p.name.replace(/'/g, "\\'")}', ${p.id})" style="background:none;border:none;color:var(--gray);cursor:pointer;font-size:18px;transition:color .2s;" onmouseover="this.style.color='var(--red)'" onmouseout="this.style.color='var(--gray)'" title="Share Product"><i class="fa-solid fa-share-nodes"></i></button>
        </div>
        <div class="detail-sub">${p.sub}</div>
        ${avg > 0 ? `<div style="display:flex;align-items:center;gap:6px;margin:6px 0">${_starsHTML(avg)}<span style="font-size:13px;color:var(--gray)">${avg.toFixed(1)} · ${reviews.length} review${reviews.length !== 1 ? 's' : ''}</span></div>` : ''}
        <p style="font-size:14px;color:var(--gray);margin:8px 0;line-height:1.6">${description}</p>
        <ul class="detail-features">${features.map(f => `<li>${f}</li>`).join('')}</ul>
        <div class="modal-actions">
          <button class="checkout-btn" onclick="addToCart(${p.id}, this, true)">Add to Cart</button>
          <button class="checkout-btn cart-clear-btn" onclick="goTo('shop');closeProductModal()">Continue Shopping</button>
        </div>
      </div>
    </div>

    <!-- Reviews section -->
    <div class="reviews-section">
      <div class="reviews-header">
        <span class="reviews-title">Customer Reviews</span>
        ${reviews.length > 0 ? `<span class="reviews-avg">${_starsHTML(avg)} ${avg.toFixed(1)}/5</span>` : ''}
      </div>

      ${reviews.length === 0
        ? `<div class="no-reviews">No reviews yet. Be the first to review!</div>`
        : reviews.map(r => `
          <div class="review-item" style="display:flex; gap:12px; margin-bottom:16px;">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--light);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">
              ${r.profilePic ? `<img src="${r.profilePic}" style="width:100%;height:100%;object-fit:cover;"/>` : `<i class="fa-regular fa-user" style="color:var(--gray)"></i>`}
            </div>
            <div style="flex:1;">
              <div class="review-top" style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
                <span class="review-user" style="font-weight:600;font-size:13px;">${r.user}</span>
                <span class="review-stars">${_starsHTML(r.rating)}</span>
                <span class="review-date" style="font-size:11px;color:var(--gray);margin-left:auto;">${r.date}</span>
              </div>
              <div class="review-text" style="font-size:13px;line-height:1.5;">${r.text}</div>
            </div>
          </div>`).join('')}

      ${currentUser ? `
        <div class="add-review">
          <div class="add-review-title">Write a Review</div>
          <div class="star-picker" id="star-picker-${p.id}">
            ${[1,2,3,4,5].map(n => `<span class="star-pick" data-val="${n}" onclick="pickStar(${p.id},${n})">☆</span>`).join('')}
          </div>
          <textarea id="review-text-${p.id}" placeholder="Share your experience with this product..." rows="3" style="width:100%;border:1px solid var(--border);padding:10px;font-family:'DM Sans',sans-serif;font-size:13px;resize:vertical;outline:none;margin-top:8px"></textarea>
          <button class="save-btn" style="margin-top:8px" onclick="submitReview(${p.id})">Submit Review</button>
        </div>` : `<div class="no-reviews" style="margin-top:12px"><a onclick="closeProductModal();showPage('page-login')" style="color:var(--red);cursor:pointer">Login</a> to write a review</div>`}
    </div>
    
    ${relatedHtml}`;
}

// Share Product (Native Share or Copy to Clipboard)
function shareProduct(name, id) {
  const url = window.location.origin + window.location.pathname + '?p=' + id;
  if (navigator.share) {
    navigator.share({
      title: 'Akhil Sports',
      text: `Check out the ${name} at Akhil Sports!`,
      url: url
    }).catch((err) => console.log('Share cancelled', err));
  } else {
    navigator.clipboard.writeText(url);
    showToastMsg('Product link copied to clipboard!', '<i class="fa-solid fa-link"></i>');
  }
}

// Swap Image in Modal (Amazon Style)
function swapModalImg(src, thumbEl) {
  document.getElementById('modal-main-img').src = src;
  document.querySelectorAll('.modal-thumb').forEach(t => t.classList.remove('active'));
  if (thumbEl) thumbEl.classList.add('active');
}

// Star rating helpers
let _pickedStars = {};
function pickStar(productId, val) {
  _pickedStars[productId] = val;
  const picker = document.getElementById('star-picker-' + productId);
  if (!picker) return;
  picker.querySelectorAll('.star-pick').forEach((s, i) => {
    s.textContent = i < val ? '★' : '☆';
    s.style.color = i < val ? '#F0B429' : '#ccc';
  });
}

function submitReview(productId) {
  const rating = _pickedStars[productId] || 0;
  const text = (document.getElementById('review-text-' + productId)?.value || '').trim();
  if (!rating) { showToastMsg('Please select a star rating', '<i class="fa-solid fa-star"></i>'); return; }
  if (!text) { showToastMsg('Please write something about the product', '<i class="fa-solid fa-pen"></i>'); return; }

  if (!reviewsData[productId]) reviewsData[productId] = [];
  reviewsData[productId].unshift({
    user: currentUser.name,
    profilePic: currentUser.profilePic || null,
    rating,
    text,
    date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  });
  Storage.save('reviewsData', reviewsData);
  delete _pickedStars[productId];
  showToastMsg('Review submitted! Thank you.', '<i class="fa-solid fa-star" style="color:var(--yellow)"></i>');
  showProductModal(productId); // re-render modal
  renderHomeProducts();
  renderShopProducts();
}

function _getAvgRating(productId) {
  const r = reviewsData[productId] || [];
  if (!r.length) return 0;
  return r.reduce((s, x) => s + x.rating, 0) / r.length;
}

function _starsHTML(avg) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span style="color:${i <= Math.round(avg) ? '#F0B429' : '#ddd'};font-size:13px">${i <= Math.round(avg) ? '★' : '☆'}</span>`;
  }
  return html;
}

document.addEventListener('DOMContentLoaded', loadProductData);
