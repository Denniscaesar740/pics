import React, { useState, useRef } from 'react';
import { UploadCloud, X, Image as ImageIcon, Video, CheckCircle2, AlertCircle } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function UploadModal({ supabase, user, existingAlbums, onClose, onUploaded }) {
  const [files, setFiles] = useState([]);
  const [album, setAlbum] = useState('Uncategorized');
  const [tagsInput, setTagsInput] = useState('');
  const [description, setDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const addFiles = (incoming) => {
    setError('');
    const valid = [];
    for (const file of Array.from(incoming)) {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        setError('Only image and video files are supported.');
        continue;
      }
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      valid.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        title: baseTitle,
        mediaType: isVideo ? 'video' : 'image',
        previewUrl: URL.createObjectURL(file),
        status: 'pending',
      });
    }
    setFiles((prev) => [...prev, ...valid]);
  };

  const removeFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const updateTitle = (id, title) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, title } : f)));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleUploadAll = async (e) => {
    e.preventDefault();
    if (!files.length) return;
    setError('');
    setUploading(true);
    setProgress({ current: 0, total: files.length });

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const cleanAlbum = album.trim() || 'Uncategorized';

    let completed = 0;
    const uploadedItems = [];

    for (const item of files) {
      try {
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: 'uploading' } : f))
        );

        const ext = item.file.name.split('.').pop() || 'bin';
        const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const storagePath = `${user.id}/${item.mediaType}s/${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(storagePath, item.file, {
            cacheControl: '3600',
            upsert: false,
            contentType: item.file.type,
          });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('media').getPublicUrl(storagePath);

        const { data: row, error: dbError } = await supabase
          .from('media_items')
          .insert({
            title: item.title.trim() || item.file.name,
            description: description.trim(),
            media_type: item.mediaType,
            storage_path: storagePath,
            public_url: urlData.publicUrl,
            mime_type: item.file.type,
            file_size: item.file.size,
            album: cleanAlbum,
            tags: parsedTags,
            user_id: user.id,
          })
          .select()
          .single();

        if (dbError) throw dbError;

        uploadedItems.push(row);
        completed += 1;
        setProgress({ current: completed, total: files.length });
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: 'done' } : f))
        );
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, status: 'error', error: err.message } : f
          )
        );
        setError(err.message || 'One or more uploads failed.');
      }
    }

    setUploading(false);
    if (uploadedItems.length > 0) {
      onUploaded(uploadedItems);
    }
    if (completed === files.length) {
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={uploading ? undefined : onClose}>
      <div className="modal-panel upload-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Upload Photos &amp; Videos</h2>
          <button className="icon-btn" onClick={onClose} disabled={uploading} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleUploadAll} className="upload-form">
          <div
            className={`dropzone ${isDragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <UploadCloud size={36} className="dropzone-icon" />
            <p className="dropzone-title">Drag &amp; drop images or videos here</p>
            <p className="muted">or click to browse from your computer</p>
          </div>

          {files.length > 0 && (
            <div className="upload-queue">
              {files.map((item) => (
                <div key={item.id} className="queue-item">
                  <div className="queue-thumb">
                    {item.mediaType === 'image' ? (
                      <img src={item.previewUrl} alt={item.title} />
                    ) : (
                      <video src={`${item.previewUrl}#t=0.5`} muted playsInline preload="auto" />
                    )}
                    <span className="queue-type-badge">
                      {item.mediaType === 'image' ? <ImageIcon size={12} /> : <Video size={12} />}
                    </span>
                  </div>

                  <div className="queue-meta">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateTitle(item.id, e.target.value)}
                      placeholder="Media title"
                      disabled={uploading}
                    />
                    <span className="muted small">
                      {item.file.name} • {formatBytes(item.file.size)}
                    </span>
                    {item.error && <span className="error-text small">{item.error}</span>}
                  </div>

                  <div className="queue-status">
                    {item.status === 'done' && <CheckCircle2 size={18} className="success-icon" />}
                    {item.status === 'error' && <AlertCircle size={18} className="error-icon" />}
                    {item.status === 'uploading' && <span className="spinner" />}
                    {item.status === 'pending' && !uploading && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeFile(item.id)}
                        aria-label="Remove file"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="form-grid">
            <label className="field">
              <span>Album / Category</span>
              <input
                type="text"
                list="album-suggestions"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="e.g. Travel, Product Shots"
                disabled={uploading}
              />
              <datalist id="album-suggestions">
                {existingAlbums.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </label>

            <label className="field">
              <span>Tags (comma-separated)</span>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. promo, 4k, nature"
                disabled={uploading}
              />
            </label>
          </div>

          <label className="field">
            <span>Description (optional)</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes or caption for this batch..."
              disabled={uploading}
            />
          </label>

          {error && <div className="alert error">{error}</div>}

          {uploading && (
            <div className="progress-wrap">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <span className="muted small">
                Uploading {progress.current} of {progress.total}...
              </span>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={uploading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!files.length || uploading}
            >
              {uploading
                ? 'Uploading...'
                : `Upload ${files.length} ${files.length === 1 ? 'File' : 'Files'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
