// ==================== CHECK AUTH ====================
if (!localStorage.getItem('isLoggedIn')) {
  window.location.href = '/';
}

// Set admin name
const adminName = localStorage.getItem('adminName') || 'ADMIN';
const adminInfoElement = document.getElementById('adminInfo');
if (adminInfoElement) {
  adminInfoElement.innerHTML = `👤 <strong>${adminName}</strong>`;
}

// ==================== DOM ELEMENTS ====================
const pageContent = document.getElementById('pageContent');
const pageTitle = document.getElementById('pageTitle');
const modalOverlay = document.getElementById('modalOverlay');
const modalBody = document.getElementById('modalBody');
const modalTitle = document.getElementById('modalTitle');
const closeModalBtn = document.getElementById('closeModalBtn');

// ==================== UTILITIES ====================
function showLoading() {
  if (pageContent) {
    pageContent.innerHTML =
      '<div class="loading-container"><div class="loading-spinner"></div><p>Loading...</p></div>';
  }
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function openModal(title, content) {
  if (modalTitle) modalTitle.textContent = title;
  if (modalBody) modalBody.innerHTML = content;
  if (modalOverlay) modalOverlay.classList.remove('hidden');
}

function closeModal() {
  if (modalOverlay) modalOverlay.classList.add('hidden');
  if (modalBody) modalBody.innerHTML = '';
}

if (closeModalBtn) {
  closeModalBtn.addEventListener('click', closeModal);
}
if (modalOverlay) {
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  showLoading();
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();

    if (pageContent) {
      pageContent.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div class="stat-info">
              <h3>${data.stats.articles}</h3>
              <p>Total Articles</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📢</div>
            <div class="stat-info">
              <h3>${data.stats.ads}</h3>
              <p>Total Ads</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-info">
              <h3>${data.stats.users}</h3>
              <p>App Users</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👑</div>
            <div class="stat-info">
              <h3>${data.stats.admins || 0}</h3>
              <p>Admins</p>
            </div>
          </div>
        </div>
        <div class="recent-activity">
          <h3>Quick Actions</h3>
          <div class="quick-actions">
            <button onclick="navigateTo('articles')" class="quick-btn primary">📝 Manage Articles</button>
            <button onclick="navigateTo('ads')" class="quick-btn secondary">📢 Manage Ads</button>
            <button onclick="navigateTo('users')" class="quick-btn tertiary">👥 Manage Users</button>
          </div>
        </div>
      `;
    }
  } catch (error) {
    if (pageContent)
      pageContent.innerHTML =
        '<div class="error-container">Failed to load dashboard</div>';
  }
}

// ==================== ARTICLES WITH MULTIPLE IMAGES ====================
let searchTimeout;

async function loadArticlesPage(searchTerm = '') {
  showLoading();
  if (pageTitle) pageTitle.textContent = 'Articles Manager';

  const res = await fetch('/api/articles');
  const data = await res.json();

  let filteredData = data.data || [];
  if (searchTerm) {
    filteredData = filteredData.filter(
      (article) =>
        article.headline?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        article.detail?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }

  if (!pageContent) return;

  if (filteredData.length === 0) {
    pageContent.innerHTML = `
      <div class="table-controls">
        <div class="search-box"><input type="text" id="searchInput" placeholder="🔍 Search articles by headline or content..." class="search-input"></div>
        <button onclick="openArticleModal()" class="primary-btn">+ New Article</button>
      </div>
      <div class="empty-state">📭 No articles found</div>
    `;
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => loadArticlesPage(e.target.value), 300);
      });
    }
    return;
  }

  pageContent.innerHTML = `
    <div class="table-controls">
      <div class="search-box"><input type="text" id="searchInput" placeholder="🔍 Search articles by headline or content..." value="${escapeHtml(
        searchTerm
      )}" class="search-input"></div>
      <button onclick="openArticleModal()" class="primary-btn">+ New Article</button>
    </div>
    <div class="stats-banner">📊 Total Articles: ${filteredData.length}</div>
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr><th>Headline</th><th>Thumbnail</th><th>Images</th><th>YouTube</th><th>Date</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${filteredData
            .map(
              (article) => `
            <tr>
              <td style="max-width: 250px;"><strong>${escapeHtml(
                article.headline
              )}</strong><br><small>${article.detail?.substring(
                0,
                50
              )}...</small></td>
              <td><img src="${
                article.thumbnail_url
              }" class="table-thumb" onerror="this.src='https://via.placeholder.com/50'"></td>
              <td>${article.additional_images?.length || 0} 📷</td>
              <td>${article.youtube_link ? '📺 Yes' : '-'}</td>
              <td>${new Date(article.created_at).toLocaleDateString()}</td>
              <td class="action-cell">
                <button onclick="editArticle('${
                  article.id
                }')" class="action-btn edit">Edit</button>
                <button onclick="deleteArticle('${
                  article.id
                }')" class="action-btn delete">Delete</button>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => loadArticlesPage(e.target.value), 300);
    });
  }
}

// CREATE/EDIT ARTICLE MODAL with multiple images
function openArticleModal(article = null) {
  const isEdit = article !== null;
  const existingImages = article?.additional_images || [];

  openModal(
    isEdit ? 'Edit Article' : 'Publish New Article',
    `
    <form id="articleForm" class="modal-form" enctype="multipart/form-data">
      ${
        isEdit
          ? `<input type="hidden" id="articleId" value="${article.id}">`
          : ''
      }
      <div class="form-group">
        <label>Headline *</label>
        <input type="text" id="articleHeadline" name="headline" value="${
          isEdit ? escapeHtml(article.headline) : ''
        }" placeholder="Enter article headline" required>
      </div>
      <div class="form-group">
        <label>Content / Detail *</label>
        <textarea id="articleDetail" name="detail" rows="5" placeholder="Write your article content here..." required>${
          isEdit ? escapeHtml(article.detail || '') : ''
        }</textarea>
      </div>
      <div class="form-group">
        <label>YouTube Link (optional)</label>
        <input type="url" id="articleYoutube" name="youtube_link" value="${
          isEdit ? escapeHtml(article.youtube_link || '') : ''
        }" placeholder="https://youtube.com/watch?v=...">
      </div>
      <div class="form-group">
        <label>Thumbnail Image *</label>
        <input type="file" id="articleThumbnail" name="thumbnail" accept="image/*" ${
          !isEdit ? 'required' : ''
        }>
        ${
          isEdit && article.thumbnail_url
            ? `<div class="current-image"><img src="${article.thumbnail_url}" width="60" style="margin-top: 8px; border-radius: 8px;"><small>Current thumbnail</small></div>`
            : ''
        }
      </div>
      <div class="form-group">
        <label>Additional Images (Max 5, for app slider)</label>
        <input type="file" id="additionalImages" name="additional_images" accept="image/*" multiple>
        <small>You can select up to 5 images. These will appear as slider in the app.</small>
        <div id="additionalImagesPreview" class="image-previews"></div>
      </div>
      ${
        isEdit && existingImages.length > 0
          ? `
        <div class="form-group">
          <label>Current Additional Images</label>
          <div class="existing-images-grid" id="existingImagesGrid">
            ${existingImages
              .map(
                (img, index) => `
              <div class="existing-image-item" data-index="${index}">
                <img src="${img}" width="60" height="60" style="object-fit:cover; border-radius:6px;">
                <button type="button" class="remove-image-btn" onclick="removeExistingImage(${index})">✖</button>
              </div>
            `
              )
              .join('')}
          </div>
          <input type="hidden" id="existingImages" name="existing_images" value='${JSON.stringify(
            existingImages
          )}'>
        </div>
      `
          : ''
      }
      <button type="submit" class="submit-btn">${
        isEdit ? '✏️ Update Article' : '📝 Publish Article'
      }</button>
    </form>
  `
  );

  // Preview additional images
  const additionalInput = document.getElementById('additionalImages');
  if (additionalInput) {
    additionalInput.addEventListener('change', function (e) {
      const previews = document.getElementById('additionalImagesPreview');
      if (previews) {
        previews.innerHTML = '';
        const files = Array.from(e.target.files).slice(0, 5);
        files.forEach((file, index) => {
          const reader = new FileReader();
          reader.onload = function (event) {
            previews.innerHTML += `
              <div class="preview-item">
                <img src="${
                  event.target.result
                }" width="70" height="50" style="object-fit:cover; border-radius:6px;">
                <span>Image ${index + 1}</span>
              </div>
            `;
          };
          reader.readAsDataURL(file);
        });
      }
    });
  }

  const form = document.getElementById('articleForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData();
      const headline = document.getElementById('articleHeadline')?.value || '';
      const detail = document.getElementById('articleDetail')?.value || '';
      const youtube_link =
        document.getElementById('articleYoutube')?.value || '';
      const thumbnailFile =
        document.getElementById('articleThumbnail')?.files[0];
      const additionalFiles =
        document.getElementById('additionalImages')?.files || [];

      formData.append('headline', headline);
      formData.append('detail', detail);
      formData.append('youtube_link', youtube_link);
      if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

      // Add additional images (max 5)
      for (let i = 0; i < Math.min(additionalFiles.length, 5); i++) {
        formData.append('additional_images', additionalFiles[i]);
      }

      // Add existing images if in edit mode
      const existingImagesInput = document.getElementById('existingImages');
      if (existingImagesInput && existingImagesInput.value) {
        formData.append('existing_images', existingImagesInput.value);
      }

      const btn = e.target.querySelector('.submit-btn');
      if (btn) {
        btn.textContent = isEdit ? 'Updating...' : 'Publishing...';
        btn.disabled = true;
      }

      try {
        let url = '/api/articles';
        let method = 'POST';
        if (isEdit) {
          const articleId = document.getElementById('articleId')?.value;
          url = `/api/articles/${articleId}`;
          method = 'PUT';
        }
        const res = await fetch(url, { method, body: formData });
        const data = await res.json();
        if (data.success) {
          closeModal();
          loadArticlesPage();
          alert(isEdit ? '✅ Article updated!' : '✅ Article published!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = isEdit ? '✏️ Update Article' : '📝 Publish Article';
          btn.disabled = false;
        }
      }
    });
  }
}

// Remove existing image function
window.removeExistingImage = function (index) {
  const existingImagesInput = document.getElementById('existingImages');
  if (existingImagesInput && existingImagesInput.value) {
    const images = JSON.parse(existingImagesInput.value);
    images.splice(index, 1);
    existingImagesInput.value = JSON.stringify(images);

    // Refresh the preview
    const grid = document.getElementById('existingImagesGrid');
    if (grid) {
      grid.innerHTML = images
        .map(
          (img, i) => `
        <div class="existing-image-item" data-index="${i}">
          <img src="${img}" width="60" height="60" style="object-fit:cover; border-radius:6px;">
          <button type="button" class="remove-image-btn" onclick="removeExistingImage(${i})">✖</button>
        </div>
      `
        )
        .join('');
    }
  }
};

async function editArticle(id) {
  showLoading();
  try {
    const res = await fetch('/api/articles');
    const data = await res.json();
    const article = data.data.find((a) => a.id == id);
    if (article) openArticleModal(article);
    else alert('Article not found');
  } catch (error) {
    alert('Error loading article: ' + error.message);
  }
}

async function deleteArticle(id) {
  if (!confirm('⚠️ Delete this article? This cannot be undone.')) return;
  const res = await fetch(`/api/articles/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) {
    loadArticlesPage();
    alert('✅ Article deleted');
  } else {
    alert('❌ Error: ' + data.error);
  }
}

// ==================== LIVE UPDATES (Score, Election Results) ====================
async function loadLivePage() {
  showLoading();
  if (pageTitle) pageTitle.textContent = 'Live Updates Manager';

  try {
    const res = await fetch('/api/live/all');
    const data = await res.json();
    const liveUpdates = data.data || [];
    const activeLive = liveUpdates.find((l) => l.is_active === true);

    if (!pageContent) return;

    pageContent.innerHTML = `
      <div class="live-header">
        <div class="live-indicator">
          <span class="pulse-dot"></span>
          <span>LIVE NOW</span>
        </div>
        <button onclick="openCreateLiveModal()" class="primary-btn">🔴 Create Live Update</button>
      </div>
      
      ${
        activeLive
          ? `
        <div class="active-live-card">
          <h3>📡 Currently LIVE</h3>
          <div class="live-content-preview">${formatLiveContent(
            activeLive.content
          )}</div>
          ${
            activeLive.youtube_link
              ? `<div class="live-youtube"><a href="${activeLive.youtube_link}" target="_blank">▶️ Watch YouTube Live</a></div>`
              : ''
          }
          <div class="live-actions">
            <button onclick="openEditLiveModal('${
              activeLive.id
            }')" class="action-btn edit">✏️ Update Live</button>
            <button onclick="deleteLive('${
              activeLive.id
            }')" class="action-btn delete">🗑️ Delete Live</button>
          </div>
          <small>Created: ${new Date(
            activeLive.created_at
          ).toLocaleString()}</small>
        </div>
      `
          : '<div class="empty-state">No active live update. Create one now!</div>'
      }
      
      <div class="live-history">
        <h3>📜 Previous Live Updates</h3>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr><th>Content</th><th>YouTube</th><th>Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${liveUpdates
                .filter((l) => !l.is_active)
                .map(
                  (update) => `
                <tr>
                  <td><div class="history-content">${formatLiveContent(
                    update.content,
                    100
                  )}</div></td>
                  <td>${update.youtube_link ? '📺 Yes' : '-'}</td>
                  <td>${new Date(update.created_at).toLocaleString()}</td>
                  <td class="action-cell">
                    <button onclick="openEditLiveModal('${
                      update.id
                    }')" class="action-btn edit">Edit</button>
                    <button onclick="setAsLive('${
                      update.id
                    }')" class="action-btn live">🔴 Set Live</button>
                    <button onclick="deleteLive('${
                      update.id
                    }')" class="action-btn delete">Delete</button>
                  </td>
                </tr>
              `
                )
                .join('')}
              ${
                liveUpdates.filter((l) => !l.is_active).length === 0
                  ? '<tr><td colspan="4" style="text-align:center;">No previous updates</td></tr>'
                  : ''
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading live page:', error);
    if (pageContent) {
      pageContent.innerHTML =
        '<div class="error-container">Failed to load live updates</div>';
    }
  }
}

// Format live content with bold and italic
function formatLiveContent(content, maxLength = null) {
  let formatted = content;
  if (maxLength && content.length > maxLength) {
    formatted = content.substring(0, maxLength) + '...';
  }
  // Convert **text** to <strong>text</strong>
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Convert _text_ to <em>text</em>
  formatted = formatted.replace(/_(.*?)_/g, '<em>$1</em>');
  return formatted;
}

// Create Live Modal
function openCreateLiveModal() {
  openModal(
    'Create Live Update',
    `
    <form id="liveForm" class="modal-form">
      <div class="form-group">
        <label>Live Content / Score Update *</label>
        <textarea id="liveContent" rows="6" placeholder="Write your live update here...
        
Tips:
  Use **bold text** for important scores
  Use _italic text_ for emphasis
  
Example:
  **INDIA: 245/4** (38.2 overs)
  _Australia needs 120 runs in 10 overs_
  **DHONI hits SIX!** What a shot!" required></textarea>
        <small>Tip: Use **bold** for scores and _italic_ for emphasis</small>
      </div>
      <div class="form-group">
        <label>YouTube Live Link (optional)</label>
        <input type="url" id="liveYoutube" placeholder="https://youtube.com/live/...">
        <small>Add YouTube live stream URL if available</small>
      </div>
      <button type="submit" class="submit-btn">🔴 GO LIVE</button>
    </form>
  `
  );

  const form = document.getElementById('liveForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = document.getElementById('liveContent')?.value || '';
      const youtube_link = document.getElementById('liveYoutube')?.value || '';

      if (!content) {
        alert('Please enter live content');
        return;
      }

      const btn = e.target.querySelector('.submit-btn');
      if (btn) {
        btn.textContent = 'Going Live...';
        btn.disabled = true;
      }

      try {
        const res = await fetch('/api/live', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, youtube_link }),
        });
        const data = await res.json();
        if (data.success) {
          closeModal();
          loadLivePage();
          alert('✅ Live update is now active!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = '🔴 GO LIVE';
          btn.disabled = false;
        }
      }
    });
  }
}

// Edit Live Modal
function openEditLiveModal(id) {
  fetch('/api/live/all')
    .then((res) => res.json())
    .then((data) => {
      const update = data.data.find((u) => u.id === id);
      if (!update) return;

      openModal(
        'Edit Live Update',
        `
        <form id="editLiveForm" class="modal-form">
          <input type="hidden" id="editLiveId" value="${update.id}">
          <div class="form-group">
            <label>Live Content / Score Update *</label>
            <textarea id="editLiveContent" rows="6" required>${escapeHtml(
              update.content
            )}</textarea>
            <small>Tip: Use **bold** for scores and _italic_ for emphasis</small>
          </div>
          <div class="form-group">
            <label>YouTube Live Link (optional)</label>
            <input type="url" id="editLiveYoutube" value="${escapeHtml(
              update.youtube_link || ''
            )}" placeholder="https://youtube.com/live/...">
          </div>
          <button type="submit" class="submit-btn">✏️ Update Live</button>
        </form>
      `
      );

      const form = document.getElementById('editLiveForm');
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const liveId = document.getElementById('editLiveId')?.value || '';
          const content =
            document.getElementById('editLiveContent')?.value || '';
          const youtube_link =
            document.getElementById('editLiveYoutube')?.value || '';

          const btn = e.target.querySelector('.submit-btn');
          if (btn) {
            btn.textContent = 'Updating...';
            btn.disabled = true;
          }

          try {
            const res = await fetch(`/api/live/${liveId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ content, youtube_link }),
            });
            const data = await res.json();
            if (data.success) {
              closeModal();
              loadLivePage();
              alert('✅ Live update updated!');
            } else {
              alert('❌ Error: ' + data.error);
            }
          } catch (error) {
            alert('❌ Failed: ' + error.message);
          } finally {
            if (btn) {
              btn.textContent = '✏️ Update Live';
              btn.disabled = false;
            }
          }
        });
      }
    });
}

async function setAsLive(id) {
  if (!confirm('Set this as the active live update?')) return;

  try {
    // First get the update content
    const getRes = await fetch('/api/live/all');
    const data = await getRes.json();
    const update = data.data.find((u) => u.id === id);

    if (!update) return;

    // Create new live with same content (this will deactivate others)
    const res = await fetch('/api/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: update.content,
        youtube_link: update.youtube_link,
      }),
    });
    const result = await res.json();
    if (result.success) {
      // Delete the old one
      await fetch(`/api/live/${id}`, { method: 'DELETE' });
      loadLivePage();
      alert('✅ Live update activated!');
    } else {
      alert('❌ Error: ' + result.error);
    }
  } catch (error) {
    alert('❌ Failed: ' + error.message);
  }
}

async function deleteLive(id) {
  if (!confirm('⚠️ Delete this live update?')) return;
  try {
    const res = await fetch(`/api/live/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      loadLivePage();
      alert('✅ Live update deleted');
    } else {
      alert('❌ Error: ' + data.error);
    }
  } catch (error) {
    alert('❌ Failed: ' + error.message);
  }
}

// ==================== ADS MANAGER ====================
let currentAdTab = 'normal';

async function loadAdsPage() {
  showLoading();
  if (pageTitle) pageTitle.textContent = 'Ads Manager';

  try {
    // Fetch normal ads
    const normalRes = await fetch('/api/ads');
    const normalData = await normalRes.json();
    const normalAds = normalData.data || [];

    // Try to fetch slider ads (if table exists)
    let sliderAds = [];
    try {
      const sliderRes = await fetch('/api/slider-ads');
      const sliderData = await sliderRes.json();
      sliderAds = sliderData.data || [];
    } catch (err) {
      console.log('Slider ads not available yet');
    }

    if (!pageContent) return;

    pageContent.innerHTML = `
      <div class="ads-tabs">
        <button class="tab-btn ${
          currentAdTab === 'slider' ? 'active' : ''
        }" onclick="switchAdTab('slider')">🎠 Slider Ads (${
      sliderAds.length
    }/5)</button>
        <button class="tab-btn ${
          currentAdTab === 'normal' ? 'active' : ''
        }" onclick="switchAdTab('normal')">📢 Normal Ads (${
      normalAds.length
    })</button>
      </div>
      
      <div id="sliderTab" class="ad-tab-content ${
        currentAdTab === 'slider' ? 'active' : ''
      }">
        <div class="table-controls">
          <div></div>
          <button onclick="openSliderModal()" class="primary-btn" ${
            sliderAds.length >= 5 ? 'disabled style="opacity:0.5;"' : ''
          }>➕ Add Slider Images (${sliderAds.length}/5)</button>
        </div>
        ${
          sliderAds.length === 0
            ? '<div class="empty-state">🎠 No slider ads yet. Add up to 5 images.</div>'
            : `<div class="slider-preview-grid">
            ${sliderAds
              .map(
                (ad, index) => `
              <div class="slider-card">
                <img src="${
                  ad.image_url
                }" class="slider-thumb" onerror="this.src='https://via.placeholder.com/300x150'">
                <div class="slider-info">
                  <strong>Slide ${index + 1}</strong>
                  ${ad.title ? `<p>${escapeHtml(ad.title)}</p>` : ''}
                  ${
                    ad.link_url
                      ? `<small>🔗 ${escapeHtml(ad.link_url)}</small>`
                      : ''
                  }
                </div>
                <button onclick="deleteSliderAd('${
                  ad.id
                }')" class="delete-slider-btn">🗑️ Delete</button>
              </div>
            `
              )
              .join('')}
          </div>`
        }
      </div>
      
      <div id="normalTab" class="ad-tab-content ${
        currentAdTab === 'normal' ? 'active' : ''
      }">
        <div class="table-controls">
          <div class="category-filter">
            <select id="categoryFilter" class="category-select" onchange="filterNormalAds()">
              <option value="all">All Categories</option>
              <option value="shop">🛍️ Shop</option>
              <option value="job">💼 Job</option>
              <option value="rent">🏠 Rent</option>
              <option value="education">📚 Education</option>
              <option value="food">🍔 Food</option>
              <option value="travel">✈️ Travel</option>
              <option value="other">📌 Other</option>
            </select>
          </div>
          <button onclick="openAdModal()" class="primary-btn">+ New Normal Ad</button>
        </div>
        <div class="stats-banner">📊 Total Normal Ads: ${normalAds.length}</div>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr><th>Business Name</th><th>Image</th><th>Category</th><th>Link</th><th>Date</th><th>Actions</th></tr>
            </thead>
            <tbody id="normalAdsBody">
              ${
                normalAds.length === 0
                  ? `
                <tr><td colspan="6" style="text-align:center; padding:40px;">No ads yet. Click + New Normal Ad to create one.</td></tr>
              `
                  : normalAds
                      .map(
                        (ad) => `
                <tr data-category="${ad.category || 'other'}">
                  <td><strong>${escapeHtml(ad.business_name)}</strong></td>
                  <td><img src="${
                    ad.image_url
                  }" class="table-thumb" onerror="this.src='https://via.placeholder.com/50'"></td>
                  <td><span class="category-badge ${
                    ad.category || 'other'
                  }">${getCategoryIcon(ad.category)} ${
                          ad.category || 'other'
                        }</span></td>
                  <td>${
                    ad.target_url
                      ? '<span class="link-indicator">🔗 Link</span>'
                      : '-'
                  }</td>
                  <td>${new Date(ad.created_at).toLocaleDateString()}</td>
                  <td class="action-cell">
                    <button onclick="deleteAd('${
                      ad.id
                    }')" class="action-btn delete">Delete</button>
                  </td>
                </tr>
              `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Add filter event listener after content is loaded
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
      categoryFilter.addEventListener('change', filterNormalAds);
    }
  } catch (error) {
    console.error('Error loading ads page:', error);
    if (pageContent) {
      pageContent.innerHTML =
        '<div class="error-container">Failed to load ads. Please check server connection.</div>';
    }
  }
}

function switchAdTab(tab) {
  currentAdTab = tab;
  loadAdsPage();
}

function filterNormalAds() {
  const category = document.getElementById('categoryFilter')?.value || 'all';
  const rows = document.querySelectorAll('#normalAdsBody tr');

  rows.forEach((row) => {
    const rowCategory = row.getAttribute('data-category');
    if (category === 'all' || rowCategory === category) {
      row.style.display = '';
    } else {
      row.style.display = 'none';
    }
  });
}

function getCategoryIcon(category) {
  const icons = {
    shop: '🛍️',
    job: '💼',
    rent: '🏠',
    education: '📚',
    food: '🍔',
    travel: '✈️',
    other: '📌',
  };
  return icons[category] || '📌';
}

// NORMAL AD MODAL
function openAdModal() {
  openModal(
    'Create Normal Ad',
    `
    <form id="adForm" class="modal-form" enctype="multipart/form-data">
      <div class="form-group">
        <label>Business Name *</label>
        <input type="text" id="adBusinessName" name="business_name" placeholder="Enter business name" required>
      </div>
      <div class="form-group">
        <label>Category *</label>
        <select id="adCategory" name="category" required>
          <option value="">Select Category</option>
          <option value="shop">🛍️ Shop</option>
          <option value="job">💼 Job</option>
          <option value="rent">🏠 Rent</option>
          <option value="education">📚 Education</option>
          <option value="food">🍔 Food</option>
          <option value="travel">✈️ Travel</option>
          <option value="other">📌 Other</option>
        </select>
      </div>
      <div class="form-group">
        <label>Website/Target URL (optional)</label>
        <input type="url" id="adTargetUrl" name="target_url" placeholder="https://example.com">
      </div>
      <div class="form-group">
        <label>Ad Image *</label>
        <input type="file" id="adImage" name="image" accept="image/*" required>
      </div>
      <button type="submit" class="submit-btn">📢 Create Ad</button>
    </form>
  `
  );

  const adForm = document.getElementById('adForm');
  if (adForm) {
    adForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData();
      const business_name =
        document.getElementById('adBusinessName')?.value || '';
      const category = document.getElementById('adCategory')?.value || '';
      const target_url = document.getElementById('adTargetUrl')?.value || '';
      const imageFile = document.getElementById('adImage')?.files[0];

      formData.append('business_name', business_name);
      formData.append('category', category);
      formData.append('target_url', target_url);
      if (imageFile) formData.append('image', imageFile);

      const btn = e.target.querySelector('.submit-btn');
      if (btn) {
        btn.textContent = 'Creating...';
        btn.disabled = true;
      }

      try {
        const res = await fetch('/api/ads', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.success) {
          closeModal();
          loadAdsPage();
          alert('✅ Ad created!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = '📢 Create Ad';
          btn.disabled = false;
        }
      }
    });
  }
}

async function deleteAd(id) {
  if (!confirm('⚠️ Delete this ad?')) return;
  try {
    const res = await fetch(`/api/ads/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      loadAdsPage();
      alert('✅ Ad deleted');
    } else {
      alert('❌ Error: ' + data.error);
    }
  } catch (error) {
    alert('❌ Failed: ' + error.message);
  }
}

// SLIDER AD MODAL (if slider_ads table exists)
function openSliderModal() {
  openModal(
    'Add Slider Images (Max 5)',
    `
    <form id="sliderForm" class="modal-form" enctype="multipart/form-data">
      <div class="form-group">
        <label>Select Images (Max 5, same size recommended)</label>
        <input type="file" id="sliderImages" name="images" accept="image/*" multiple required>
        <small>You can select up to 5 images. 1200x400px recommended.</small>
      </div>
      <div id="imagePreviews" class="image-previews"></div>
      <button type="submit" class="submit-btn">📤 Upload Slider Images</button>
    </form>
  `
  );

  const sliderImages = document.getElementById('sliderImages');
  if (sliderImages) {
    sliderImages.addEventListener('change', function (e) {
      const previews = document.getElementById('imagePreviews');
      if (previews) {
        previews.innerHTML = '';
        const files = Array.from(e.target.files);
        files.forEach((file, index) => {
          const reader = new FileReader();
          reader.onload = function (event) {
            previews.innerHTML += `
              <div class="preview-item">
                <img src="${
                  event.target.result
                }" width="70" height="50" style="object-fit:cover; border-radius:6px;">
                <span>Slide ${index + 1}</span>
              </div>
            `;
          };
          reader.readAsDataURL(file);
        });
      }
    });
  }

  const sliderForm = document.getElementById('sliderForm');
  if (sliderForm) {
    sliderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const files = document.getElementById('sliderImages')?.files;
      if (!files || files.length === 0) {
        alert('Please select at least one image');
        return;
      }
      if (files.length > 5) {
        alert('Maximum 5 images allowed');
        return;
      }

      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('images', files[i]);
      }

      const btn = e.target.querySelector('.submit-btn');
      if (btn) {
        btn.textContent = 'Uploading...';
        btn.disabled = true;
      }

      try {
        const res = await fetch('/api/slider-ads', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data.success) {
          closeModal();
          loadAdsPage();
          alert('✅ Slider images uploaded!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = '📤 Upload Slider Images';
          btn.disabled = false;
        }
      }
    });
  }
}

async function deleteSliderAd(id) {
  if (!confirm('⚠️ Delete this slider image?')) return;
  try {
    const res = await fetch(`/api/slider-ads/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      loadAdsPage();
      alert('✅ Slider image deleted');
    }
  } catch (error) {
    alert('❌ Failed: ' + error.message);
  }
}

// ==================== USERS & ADMINS ====================
let userSearchTimeout;

async function loadUsersPage(searchTerm = '') {
  showLoading();
  if (pageTitle) pageTitle.textContent = 'User Management';

  try {
    const usersRes = await fetch('/api/users');
    const usersData = await usersRes.json();

    const adminsRes = await fetch('/api/admins');
    const adminsData = await adminsRes.json();

    let users = usersData.data || [];
    let admins = adminsData.data || [];

    if (searchTerm) {
      users = users.filter(
        (user) =>
          user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.mobile?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      admins = admins.filter(
        (admin) =>
          admin.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          admin.admin_id?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (!pageContent) return;

    pageContent.innerHTML = `
      <div class="table-controls">
        <div class="search-box">
          <input type="text" id="userSearchInput" placeholder="🔍 Search users by name, mobile, email or admin ID..." value="${escapeHtml(
            searchTerm
          )}" class="search-input">
        </div>
        <div class="button-group">
          <button onclick="openUserModal()" class="primary-btn">➕ Add User</button>
          <button onclick="openAdminModal()" class="secondary-btn">Add Admin</button>
        </div>
      </div>
      
      ${
        searchTerm
          ? `
        <div class="search-summary">
          🔍 Found ${admins.length} admin${
              admins.length !== 1 ? 's' : ''
            } and ${users.length} user${
              users.length !== 1 ? 's' : ''
            } matching "${escapeHtml(searchTerm)}"
        </div>
      `
          : ''
      }
      
      <div class="stats-banner" style="background:#d4edda; color:#155724;">
        👑 Admins (${admins.length})
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr><th>Name</th><th>Admin ID</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${
              admins.length === 0
                ? `
              <tr><td colspan="4" style="text-align:center; padding:40px;">No admins found</td></tr>
            `
                : admins
                    .map(
                      (admin) => `
              <tr>
                <td><strong>${escapeHtml(admin.name)}</strong></td>
                <td>${admin.admin_id}</td>
                <td>${new Date(admin.created_at).toLocaleDateString()}</td>
                <td>
                  <button onclick="editAdmin('${
                    admin.id
                  }')" class="action-btn edit">Edit</button>
                  <button onclick="deleteAdmin('${
                    admin.id
                  }')" class="action-btn delete">Delete</button>
                </td>
              </tr>
            `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      
      <div class="stats-banner" style="margin-top:30px; background:#e6f7ff; color:#0050b3;">
        👥 App Users (${users.length})
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr><th>Name</th><th>Mobile</th><th>Email</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${
              users.length === 0
                ? `
              <tr><td colspan="5" style="text-align:center; padding:40px;">No users found</td></tr>
            `
                : users
                    .map(
                      (user) => `
              <tr>
                <td><strong>${escapeHtml(user.name)}</strong></td>
                <td>${user.mobile || '-'}</td>
                <td>${user.email || '-'}</td>
                <td>${new Date(user.created_at).toLocaleDateString()}</td>
                <td>
                  <button onclick="editUser('${
                    user.id
                  }')" class="action-btn edit">Edit</button>
                  <button onclick="deleteUser('${
                    user.id
                  }')" class="action-btn delete">Delete</button>
                </td>
              </tr>
            `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;

    // Safe search input listener
    const searchInput = document.getElementById('userSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(userSearchTimeout);
        userSearchTimeout = setTimeout(
          () => loadUsersPage(e.target.value),
          300
        );
      });
    }
  } catch (error) {
    console.error('Error loading users:', error);
    if (pageContent) {
      pageContent.innerHTML =
        '<div class="error-container">Failed to load users. Please check server connection.</div>';
    }
  }
}

function openUserModal(user = null) {
  const isEdit = user !== null;

  openModal(
    isEdit ? 'Edit User' : 'Add New User',
    `
    <form id="userForm" class="modal-form">
      ${isEdit ? `<input type="hidden" id="userId" value="${user.id}">` : ''}
      <div class="form-group">
        <label>Full Name *</label>
        <input type="text" id="userName" value="${
          isEdit ? escapeHtml(user.name) : ''
        }" required>
      </div>
      <div class="form-group">
        <label>Mobile Number</label>
        <input type="tel" id="userMobile" value="${
          isEdit ? escapeHtml(user.mobile || '') : ''
        }" placeholder="Optional">
      </div>
      <div class="form-group">
        <label>Email</label>
        <input type="email" id="userEmail" value="${
          isEdit ? escapeHtml(user.email || '') : ''
        }" placeholder="Optional">
      </div>
      <button type="submit" class="submit-btn">${
        isEdit ? '✏️ Update User' : '➕ Add User'
      }</button>
    </form>
  `
  );

  const form = document.getElementById('userForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('userName')?.value || '';
      const mobile = document.getElementById('userMobile')?.value || '';
      const email = document.getElementById('userEmail')?.value || '';
      const btn = e.target.querySelector('.submit-btn');

      if (btn) {
        btn.textContent = isEdit ? 'Updating...' : 'Adding...';
        btn.disabled = true;
      }

      let url = '/api/users';
      let method = 'POST';
      let body = { name, mobile, email };

      if (isEdit) {
        const userId = document.getElementById('userId')?.value;
        url = `/api/users/${userId}`;
        method = 'PUT';
      }

      try {
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (data.success) {
          closeModal();
          loadUsersPage();
          alert(isEdit ? '✅ User updated!' : '✅ User added!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = isEdit ? '✏️ Update User' : '➕ Add User';
          btn.disabled = false;
        }
      }
    });
  }
}

function openAdminModal(admin = null) {
  const isEdit = admin !== null;

  openModal(
    isEdit ? 'Edit Admin' : 'Add New Admin',
    `
    <form id="adminForm" class="modal-form">
      ${isEdit ? `<input type="hidden" id="adminId" value="${admin.id}">` : ''}
      <div class="form-group">
        <label>Full Name *</label>
        <input type="text" id="adminName" value="${
          isEdit ? escapeHtml(admin.name) : ''
        }" required>
      </div>
      <div class="form-group">
        <label>Admin ID *</label>
        <input type="text" id="adminAdminId" value="${
          isEdit ? escapeHtml(admin.admin_id) : ''
        }" placeholder="e.g., ADMIN001" required>
      </div>
      <div class="form-group">
        <label>Password ${
          isEdit ? '(Leave blank to keep current)' : '*'
        }</label>
        <input type="password" id="adminPassword" ${!isEdit ? 'required' : ''}>
      </div>
      <button type="submit" class="submit-btn">${
        isEdit ? '✏️ Update Admin' : '👑 Add Admin'
      }</button>
    </form>
  `
  );

  const form = document.getElementById('adminForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('adminName')?.value || '';
      const admin_id = document.getElementById('adminAdminId')?.value || '';
      const password = document.getElementById('adminPassword')?.value || '';
      const btn = e.target.querySelector('.submit-btn');

      if (!isEdit && !password) {
        alert('❌ Password required for new admin');
        return;
      }

      if (btn) {
        btn.textContent = isEdit ? 'Updating...' : 'Adding...';
        btn.disabled = true;
      }

      try {
        let url, method, body;

        if (isEdit) {
          const adminId = document.getElementById('adminId')?.value;
          url = `/api/admins/${adminId}`;
          method = 'PUT';
          body = { name, admin_id };
          if (password) body.password = password;
        } else {
          url = '/api/admins';
          method = 'POST';
          body = { name, admin_id, password };
        }

        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();

        if (data.success) {
          closeModal();
          loadUsersPage();
          alert(isEdit ? '✅ Admin updated!' : '✅ Admin added!');
        } else {
          alert('❌ Error: ' + data.error);
        }
      } catch (error) {
        alert('❌ Failed: ' + error.message);
      } finally {
        if (btn) {
          btn.textContent = isEdit ? '✏️ Update Admin' : '👑 Add Admin';
          btn.disabled = false;
        }
      }
    });
  }
}

async function editUser(id) {
  const res = await fetch('/api/users');
  const data = await res.json();
  const user = data.data.find((u) => u.id == id);
  if (user) openUserModal(user);
}

async function editAdmin(id) {
  const res = await fetch('/api/admins');
  const data = await res.json();
  const admin = data.data.find((a) => a.id == id);
  if (admin) openAdminModal(admin);
}

async function deleteUser(id) {
  if (!confirm('⚠️ Delete this user?')) return;
  const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) {
    loadUsersPage();
    alert('✅ User deleted');
  }
}

async function deleteAdmin(id) {
  if (!confirm('⚠️ Delete this admin?')) return;
  const res = await fetch(`/api/admins/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) {
    loadUsersPage();
    alert('✅ Admin deleted');
  }
}

function getCategoryIcon(category) {
  const icons = {
    shop: '🛍️',
    job: '💼',
    rent: '🏠',
    education: '📚',
    food: '🍔',
    travel: '✈️',
    other: '📌',
  };
  return icons[category] || '📌';
}

// ==================== NAVIGATION ====================
function navigateTo(page) {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach((item) => item.classList.remove('active'));
  const activeNav = document.querySelector(`[data-page="${page}"]`);
  if (activeNav) activeNav.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    articles: 'Articles Manager',
    live: 'Live Updates Manager',
    ads: 'Ads Manager',
    users: 'User Management',
  };
  if (pageTitle) pageTitle.textContent = titles[page] || 'Dashboard';

  if (page === 'dashboard') loadDashboard();
  else if (page === 'articles') loadArticlesPage();
  else if (page === 'live') loadLivePage();
  else if (page === 'ads') loadAdsPage();
  else if (page === 'users') loadUsersPage();
}

const navButtons = document.querySelectorAll('.nav-item');
navButtons.forEach((btn) => {
  btn.addEventListener('click', () => navigateTo(btn.dataset.page));
});

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('adminName');
    localStorage.removeItem('rememberedUser');
    window.location.href = '/';
  });
}

// ==================== INITIALIZE ====================
loadDashboard();
