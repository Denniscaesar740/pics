import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Film,
  Image as ImageIcon,
  Layers,
  LogOut,
  Plus,
  Search,
  Play,
  RefreshCw,
  FolderOpen,
  ExternalLink,
} from 'lucide-react';
import { getSupabaseConfig, getSupabaseClient } from './lib/supabase';
import SupabaseSetup from './components/SupabaseSetup';
import AuthScreen from './components/AuthScreen';
import UploadModal from './components/UploadModal';
import MediaViewerModal from './components/MediaViewerModal';

export default function App() {
  const config = useMemo(() => getSupabaseConfig(), []);
  const supabase = useMemo(() => getSupabaseClient(), []);

  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [items, setItems] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'image' | 'video'
  const [albumFilter, setAlbumFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');

  const [showUpload, setShowUpload] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      setAuthReady(true);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const loadMedia = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingMedia(true);
    setFetchError('');
    try {
      const { data, error } = await supabase
        .from('media_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      setFetchError(
        err.message || 'Could not load media_items. Make sure you ran supabase/schema.sql.'
      );
    } finally {
      setLoadingMedia(false);
    }
  }, [supabase, session]);

  useEffect(() => {
    if (session) {
      loadMedia();
    } else {
      setItems([]);
    }
  }, [session, loadMedia]);

  const albums = useMemo(() => {
    const set = new Set(['Uncategorized']);
    items.forEach((item) => {
      if (item.album) set.add(item.album);
    });
    return Array.from(set).sort();
  }, [items]);

  const allTags = useMemo(() => {
    const counts = new Map();
    items.forEach((item) => {
      (item.tags || []).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([tag]) => tag);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.media_type !== typeFilter) return false;
      if (albumFilter !== 'all' && item.album !== albumFilter) return false;
      if (tagFilter && !(item.tags || []).includes(tagFilter)) return false;
      if (q) {
        const hay = [
          item.title,
          item.description,
          item.album,
          ...(item.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, typeFilter, albumFilter, tagFilter, search]);

  const selectedIndex = useMemo(
    () => filteredItems.findIndex((i) => i.id === selectedId),
    [filteredItems, selectedId]
  );
  const selectedItem = selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  const stats = useMemo(() => {
    const photos = items.filter((i) => i.media_type === 'image').length;
    const videos = items.filter((i) => i.media_type === 'video').length;
    return { total: items.length, photos, videos, albums: albums.length };
  }, [items, albums]);

  if (!config.isConfigured) {
    return <SupabaseSetup />;
  }

  if (!authReady) {
    return (
      <div className="center-page">
        <span className="spinner large" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen supabase={supabase} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-inline">
            <Film size={22} />
            <span>MediaVault CMS</span>
          </div>
        </div>

        <div className="topbar-right">
          <a
            className="btn btn-ghost btn-sm"
            href={import.meta.env.VITE_SITE_URL || '../index.html'}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={15} />
            View Site
          </a>
          <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
            <Plus size={16} />
            Upload Media
          </button>
          <span className="user-chip" title={session.user.email}>
            {session.user.email}
          </span>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="stats-row">
          <div className="stat-card">
            <Layers size={18} />
            <div>
              <strong>{stats.total}</strong>
              <span>Total Items</span>
            </div>
          </div>
          <div className="stat-card">
            <ImageIcon size={18} />
            <div>
              <strong>{stats.photos}</strong>
              <span>Photos</span>
            </div>
          </div>
          <div className="stat-card">
            <Film size={18} />
            <div>
              <strong>{stats.videos}</strong>
              <span>Videos</span>
            </div>
          </div>
          <div className="stat-card">
            <FolderOpen size={18} />
            <div>
              <strong>{stats.albums}</strong>
              <span>Albums</span>
            </div>
          </div>
        </section>

        <section className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search titles, tags, albums..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <div className="segmented">
              <button
                className={typeFilter === 'all' ? 'active' : ''}
                onClick={() => setTypeFilter('all')}
              >
                All
              </button>
              <button
                className={typeFilter === 'image' ? 'active' : ''}
                onClick={() => setTypeFilter('image')}
              >
                Photos
              </button>
              <button
                className={typeFilter === 'video' ? 'active' : ''}
                onClick={() => setTypeFilter('video')}
              >
                Videos
              </button>
            </div>

            <select
              className="select-input"
              value={albumFilter}
              onChange={(e) => setAlbumFilter(e.target.value)}
            >
              <option value="all">All Albums</option>
              {albums.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <button
              className="icon-btn"
              onClick={loadMedia}
              title="Refresh gallery"
              disabled={loadingMedia}
            >
              <RefreshCw size={17} className={loadingMedia ? 'spin' : ''} />
            </button>
          </div>
        </section>

        {allTags.length > 0 && (
          <div className="tag-bar">
            <button
              className={`tag-chip ${tagFilter === '' ? 'active' : ''}`}
              onClick={() => setTagFilter('')}
            >
              All tags
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                className={`tag-chip ${tagFilter === tag ? 'active' : ''}`}
                onClick={() => setTagFilter(tagFilter === tag ? '' : tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {fetchError && <div className="alert error">{fetchError}</div>}

        {loadingMedia && items.length === 0 ? (
          <div className="empty-state">
            <span className="spinner large" />
            <p className="muted">Loading your media library...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <ImageIcon size={44} className="muted" />
            <h3>{items.length === 0 ? 'Your media library is empty' : 'No matching media'}</h3>
            <p className="muted">
              {items.length === 0
                ? 'Upload your first photo or video to get started.'
                : 'Try clearing your search or changing filters.'}
            </p>
            {items.length === 0 && (
              <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
                <Plus size={16} /> Upload Media
              </button>
            )}
          </div>
        ) : (
          <section className="media-grid">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="media-card"
                onClick={() => setSelectedId(item.id)}
              >
                <div className="media-thumb">
                  {item.media_type === 'image' ? (
                    <img src={item.public_url} alt={item.title} loading="lazy" />
                  ) : (
                    <>
                      <video
                        src={`${item.public_url}#t=0.5`}
                        muted
                        playsInline
                        preload="auto"
                        onLoadedMetadata={(e) => {
                          const v = e.currentTarget;
                          if (v.duration > 0 && v.currentTime === 0) {
                            v.currentTime = Math.min(0.5, v.duration * 0.25);
                          }
                        }}
                      />
                      <span className="video-badge">
                        <Play size={14} fill="currentColor" /> Video
                      </span>
                    </>
                  )}
                </div>

                <div className="media-card-body">
                  <h4 title={item.title}>{item.title}</h4>
                  <div className="media-card-meta">
                    <span className="album-pill">{item.album}</span>
                    <span className="muted small">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {item.tags?.length > 0 && (
                    <div className="card-tags">
                      {item.tags.slice(0, 3).map((t) => (
                        <span key={t}>#{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {showUpload && (
        <UploadModal
          supabase={supabase}
          user={session.user}
          existingAlbums={albums}
          onClose={() => setShowUpload(false)}
          onUploaded={(newRows) => setItems((prev) => [...newRows, ...prev])}
        />
      )}

      {selectedItem && (
        <MediaViewerModal
          key={selectedItem.id}
          item={selectedItem}
          supabase={supabase}
          existingAlbums={albums}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex < filteredItems.length - 1}
          onPrev={() => setSelectedId(filteredItems[selectedIndex - 1].id)}
          onNext={() => setSelectedId(filteredItems[selectedIndex + 1].id)}
          onClose={() => setSelectedId(null)}
          onUpdated={(updated) =>
            setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
          }
          onDeleted={(deletedId) =>
            setItems((prev) => prev.filter((i) => i.id !== deletedId))
          }
        />
      )}
    </div>
  );
}
