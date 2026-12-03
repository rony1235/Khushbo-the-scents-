import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Upload } from 'lucide-react';

interface AdminImageFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  adminToken: string;
  compact?: boolean;
}

export const AdminImageField: React.FC<AdminImageFieldProps> = ({
  label,
  value,
  onChange,
  adminToken,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (file.size > 4.5 * 1024 * 1024) {
      setError('Image must be under 4.5 MB.');
      return;
    }

    setUploading(true);
    try {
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
        setError(data.error || 'Upload failed.');
        return;
      }
      onChange(data.url);
    } catch {
      setError('Failed to upload image.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-medium text-slate-300">{label}</label>
      <div className="flex items-center gap-2.5">
        <div
          className={`${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          } rounded-lg bg-[#0B0E11] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-4 h-4 text-slate-500" />
          )}
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/... or /uploads/..."
          className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#C8A464]"
        />

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFile}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploading ? 'Saving...' : 'Upload'}</span>
        </button>
      </div>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
};
