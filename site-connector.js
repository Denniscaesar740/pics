(function () {
  const cfg = window.MEDIAVAULT_CONFIG || {};
  const supabaseUrl = (cfg.supabaseUrl || '').trim().replace(/\/+$/, '');
  const supabaseAnonKey = (cfg.supabaseAnonKey || '').trim();

  function injectStyles() {
    if (document.getElementById('mediavault-connector-styles')) return;
    const style = document.createElement('style');
    style.id = 'mediavault-connector-styles';
    style.textContent = `
      #mv-uploads-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 10px;
        list-style: none;
        margin: 0 0 14px 0;
        padding: 0;
      }
      #mv-uploads-grid .mv-tile {
        position: relative;
        display: block;
        width: 100%;
        aspect-ratio: 3 / 4;
        overflow: hidden;
        border-radius: 4px;
        background: #111;
      }
      #mv-uploads-grid .mv-tile a {
        display: block;
        width: 100%;
        height: 100%;
      }
      #mv-uploads-grid .mv-tile img,
      #mv-uploads-grid .mv-tile video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .mv-video-badge {
        position: absolute;
        bottom: 8px;
        right: 8px;
        background: rgba(0, 0, 0, 0.78);
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 999px;
        pointer-events: none;
        letter-spacing: 0.03em;
      }
      .mv-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(0, 0, 0, 0.88);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .mv-modal-box {
        position: relative;
        max-width: 960px;
        width: 100%;
        max-height: 90vh;
        background: #141720;
        border: 1px solid #2a3042;
        border-radius: 12px;
        overflow: hidden;
        color: #f3f4f6;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        display: flex;
        flex-direction: column;
      }
      .mv-modal-media {
        background: #000;
        display: flex;
        align-items: center;
        justify-content: center;
        max-height: 75vh;
        overflow: hidden;
      }
      .mv-modal-media img,
      .mv-modal-media video {
        max-width: 100%;
        max-height: 75vh;
        object-fit: contain;
      }
      .mv-modal-footer {
        padding: 12px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        border-top: 1px solid #2a3042;
      }
      .mv-modal-title {
        font-weight: 600;
        font-size: 15px;
      }
      .mv-modal-meta {
        font-size: 12px;
        color: #9ca3af;
        margin-top: 2px;
      }
      .mv-close-btn {
        background: #1d2230;
        color: #fff;
        border: 1px solid #2a3042;
        border-radius: 8px;
        padding: 6px 12px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
      }
    `;
    document.head.appendChild(style);
  }

  function openLightbox(item) {
    const backdrop = document.createElement('div');
    backdrop.className = 'mv-modal-backdrop';

    const box = document.createElement('div');
    box.className = 'mv-modal-box';

    const mediaWrap = document.createElement('div');
    mediaWrap.className = 'mv-modal-media';

    if (item.media_type === 'video') {
      const video = document.createElement('video');
      video.src = item.public_url;
      video.controls = true;
      video.autoplay = true;
      mediaWrap.appendChild(video);
    } else {
      const img = document.createElement('img');
      img.src = item.public_url;
      img.alt = item.title || '';
      mediaWrap.appendChild(img);
    }

    const footer = document.createElement('div');
    footer.className = 'mv-modal-footer';

    const info = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.className = 'mv-modal-title';
    titleEl.textContent = item.title || 'Untitled';
    info.appendChild(titleEl);

    const metaParts = [];
    if (item.album) metaParts.push(item.album);
    if (Array.isArray(item.tags) && item.tags.length) {
      metaParts.push(item.tags.map((t) => `#${t}`).join(' '));
    }
    if (metaParts.length) {
      const metaEl = document.createElement('div');
      metaEl.className = 'mv-modal-meta';
      metaEl.textContent = metaParts.join(' • ');
      info.appendChild(metaEl);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'mv-close-btn';
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';

    const close = () => backdrop.remove();
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    footer.appendChild(info);
    footer.appendChild(closeBtn);
    box.appendChild(mediaWrap);
    box.appendChild(footer);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  }

  function createTile(item) {
    const li = document.createElement('li');
    li.className = 'mv-tile';

    const link = document.createElement('a');
    link.href = item.public_url;
    link.title = item.title || '';
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openLightbox(item);
    });

    if (item.media_type === 'video') {
      const video = document.createElement('video');
      video.src = `${item.public_url}#t=0.5`;
      video.muted = true;
      video.preload = 'auto';
      video.playsInline = true;
      video.addEventListener('loadedmetadata', () => {
        if (video.duration > 0 && video.currentTime === 0) {
          video.currentTime = Math.min(0.5, video.duration * 0.25);
        }
      });
      link.appendChild(video);

      const badge = document.createElement('span');
      badge.className = 'mv-video-badge';
      badge.textContent = '▶ VIDEO';
      link.appendChild(badge);
    } else {
      const img = document.createElement('img');
      img.src = item.public_url;
      img.alt = item.title || '';
      img.loading = 'lazy';
      link.appendChild(img);
    }

    li.appendChild(link);
    return li;
  }

  async function loadCmsMedia() {
    injectStyles();

    if (!supabaseUrl || !supabaseAnonKey) {
      return;
    }

    const tiles = document.getElementById('tiles');
    if (!tiles) return;

    try {
      const headers = { apikey: supabaseAnonKey };
      if (supabaseAnonKey.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${supabaseAnonKey}`;
      }
      const res = await fetch(
        `${supabaseUrl}/rest/v1/media_items?select=*&order=created_at.desc`,
        { headers }
      );
      if (!res.ok) return;
      const items = await res.json();
      if (!Array.isArray(items) || !items.length) return;

      let grid = document.getElementById('mv-uploads-grid');
      if (!grid) {
        grid = document.createElement('ul');
        grid.id = 'mv-uploads-grid';
        tiles.parentNode.insertBefore(grid, tiles);
      }

      const fragment = document.createDocumentFragment();
      items.forEach((item) => {
        fragment.appendChild(createTile(item));
      });
      grid.innerHTML = '';
      grid.appendChild(fragment);
    } catch (err) {
      console.warn('MediaVault connector could not load Supabase media:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCmsMedia);
  } else {
    loadCmsMedia();
  }
})();
