import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Image as ImageIcon, Loader2, Plus, Star, Upload, X } from 'lucide-react';

interface AdminMultiImageFieldProps {
  label: string;
  helperText?: string;
  images: string[];
  onChange: (nextImages: string[]) => void;
  adminToken: string;
  compact?: boolean;
}

export const AdminMultiImageField: React.FC<AdminMultiImageFieldProps> = ({
  label,
  helperText,
  images,
  onChange,
  adminToken,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');

  const addImages = (newUrls: string[]) => {
    const cleaned = newUrls.map((u) => u.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    const seen = new Set(images);
    const merged = [...images];
    for (const u of cleaned) {
      if (!seen.has(u)) {
        seen.add(u);
        merged.push(u);
      }
    }
    onChange(merged);
  };

  const handleAddUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setError('');
    if (images.includes(clean)) {
      setError('This image URL is already in the gallery.');
      return;
    }
    addImages([clean]);
    setUrlInput('');
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');

    const oversized = files.find((f) => f.size > 4.5 * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 4.5 MB upload limit.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(
          files.length > 1 ? `Uploading ${i + 1}/${files.length}...` : 'Uploading...'
        );
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Could not read file.'));
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ dataUrl }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }
        uploadedUrls.push(data.url);
      }

      addImages(uploadedUrls);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      setUploadProgress('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAt = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [picked] = next.splice(from, 1);
    next.splice(to, 0, picked);
    onChange(next);
  };

  const setPrimary = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    const next = [...images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-300">
            {label}{' '}
            <span className="text-slate-500 font-normal">({images.length} added)</span>
          </label>
          {helperText && <p className="text-[10px] text-slate-400 mt-0.5">{helperText}</p>}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFilesSelected}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className={`${
            compact ? 'h-8 px-2.5 text-[11px]' : 'h-8 px-3 text-xs'
          } rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 font-medium text-slate-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50`}
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{uploading ? uploadProgress || 'Uploading...' : 'Upload Images'}</span>
        </button>
      </div>

      {/* Thumbnail Strip */}
      {images.length > 0 ? (
        <div
          className={
            compact
              ? 'flex flex-wrap gap-2'
              : 'grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5'
          }
        >
          {images.map((url, idx) => (
            <div
              key={`${idx}-${url}`}
              className={`group relative rounded-lg overflow-hidden bg-[#13171D] border ${
                idx === 0 ? 'border-[#C8A464]' : 'border-white/15'
              } ${compact ? 'w-16 h-16 shrink-0' : 'aspect-square'}`}
            >
              <img
                src={url}
                alt={`${label} ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* Primary Badge */}
              {idx === 0 && (
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#C8A464] text-[#121212] text-[9px] font-bold uppercase tracking-wide leading-none">
                  1st
                </span>
              )}

              {/* Remove Button */}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-3 h-3" />
              </button>

              {/* Bottom Reorder / Set Primary Controls */}
              <div className="absolute inset-x-0 bottom-0 bg-black/75 px-1 py-0.5 flex items-center justify-between gap-0.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveImage(idx, idx - 1)}
                  aria-label="Move image left"
                  className="w-5 h-5 rounded hover:bg-white/20 text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-2.5 h-2.5" />
                </button>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    title="Set as Primary Image"
                    aria-label="Set as primary image"
                    className="px-1 h-5 rounded hover:bg-[#C8A464] hover:text-[#121212] text-[#C8A464] text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Star className="w-2.5 h-2.5" />
                    {!compact && <span>1st</span>}
                  </button>
                )}
                <button
                  type="button"
                  disabled={idx === images.length - 1}
                  onClick={() => moveImage(idx, idx + 1)}
                  aria-label="Move image right"
                  className="w-5 h-5 rounded hover:bg-white/20 text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#13171D] border border-dashed border-white/15 text-[11px] text-slate-400">
          <ImageIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>
            {compact
              ? 'No variant-specific photos yet — product default gallery will be shown.'
              : 'No gallery images added yet. Upload files or paste an image URL below.'}
          </span>
        </div>
      )}

      {/* Paste URL + Add Gallery Image */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="Paste image URL (/images/... or https://...)"
          className={`flex-1 min-w-0 ${
            compact ? 'h-8 text-[11px]' : 'h-9 text-xs'
          } px-3 rounded-lg bg-[#13171D] border border-white/10 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#C8A464]`}
        />
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={!urlInput.trim()}
          className={`${
            compact ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
          } rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-45`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{compact ? 'Add' : '+ Add Gallery Image'}</span>
        </button>
      </div>

      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
};
