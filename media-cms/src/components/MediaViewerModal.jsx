import React, { useState } from 'react';
import {
  X,
  Trash2,
  Download,
  Copy,
  Check,
  Save,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Folder,
  Tag,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function MediaViewerModal({
  item,
  supabase,
  existingAlbums,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [title, setTitle] = useState(item.title || '');
  const [album, setAlbum] = useState(item.album || 'Uncategorized');
  const [tagsInput, setTagsInput] = useState((item.tags || []).join(', '));
  const [description, setDescription] = useState(item.description || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);

    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const { data, error: updateError } = await supabase
        .from('media_items')
        .update({
          title: title.trim() || item.title,
          album: album.trim() || 'Uncategorized',
          tags: parsedTags,
          description: description.trim(),
        })
        .eq('id', item.id)
        .select()
        .single();

      if (updateError) throw updateError;
      onUpdated(data);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setError(err.message || 'Failed to update metadata.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    setDeleting(true);
    setError('');

    try {
      const { error: storageError } = await supabase.storage
        .from('media')
        .remove([item.storage_path]);
      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('media_items')
        .delete()
        .eq('id', item.id);
      if (dbError) throw dbError;

      onDeleted(item.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to delete media.');
      setDeleting(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(item.public_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel viewer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="viewer-stage">
          {hasPrev && (
            <button className="nav-arrow prev" onClick={onPrev} aria-label="Previous media">
              <ChevronLeft size={24} />
            </button>
          )}

          {item.media_type === 'image' ? (
            <img src={item.public_url} alt={item.title} className="viewer-media" />
          ) : (
            <video
              key={item.id}
              src={item.public_url}
              controls
              autoPlay
              className="viewer-media"
            />
          )}

          {hasNext && (
            <button className="nav-arrow next" onClick={onNext} aria-label="Next media">
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        <aside className="viewer-sidebar">
          <div className="modal-header">
            <span className="pill">{item.media_type === 'video' ? 'Video' : 'Photo'}</span>
            <button className="icon-btn" onClick={onClose} aria-label="Close viewer">
              <X size={20} />
            </button>
          </div>

          <div className="viewer-actions-row">
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyUrl}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied URL' : 'Copy URL'}
            </button>
            <a
              href={item.public_url}
              download={item.title}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm"
            >
              <Download size={14} /> Open
            </a>
          </div>

          <form onSubmit={handleSave} className="form-stack">
            <label className="field">
              <span>Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>
                <Folder size={13} /> Album
              </span>
              <input
                type="text"
                list="viewer-albums"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
              />
              <datalist id="viewer-albums">
                {existingAlbums.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </label>

            <label className="field">
              <span>
                <Tag size={13} /> Tags
              </span>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="comma, separated, tags"
              />
            </label>

            <label className="field">
              <span>Description</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            {error && <div className="alert error">{error}</div>}
            {savedNotice && <div className="alert success">Changes saved!</div>}

            <div className="sidebar-footer">
              <button type="submit" className="btn btn-primary" disabled={saving || deleting}>
                <Save size={15} />
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={saving || deleting}
              >
                <Trash2 size={15} />
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </form>

          <div className="meta-facts">
            <div>
              <Calendar size={13} />
              <span>{new Date(item.created_at).toLocaleString()}</span>
            </div>
            <div>
              <span>Size: {formatBytes(item.file_size)}</span>
              <span>•</span>
              <span>{item.mime_type}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
