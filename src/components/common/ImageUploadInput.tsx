import React, { useState, useRef } from 'react';
import { Upload, Link2, X, Image as ImageIcon, CheckCircle, Camera } from 'lucide-react';

interface ImageUploadInputProps {
  label: string;
  sublabel?: string;
  value?: string;
  onChange: (imageUrl: string) => void;
  idPrefix?: string;
  placeholder?: string;
  aspectRatio?: 'square' | 'wide';
}

export const ImageUploadInput: React.FC<ImageUploadInputProps> = ({
  label,
  sublabel,
  value,
  onChange,
  idPrefix = 'img-upload',
  placeholder = 'https://example.com/photo.jpg',
  aspectRatio = 'wide',
}) => {
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState(value && value.startsWith('http') ? value : '');
  const [isCompressing, setIsCompressing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compress & convert file to optimized Base64
  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPG, PNG, WEBP)');
      return;
    }

    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDimension = aspectRatio === 'square' ? 600 : 900;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          onChange(compressedDataUrl);
        } else {
          onChange(e.target?.result as string);
        }
        setIsCompressing(false);
      };
      img.onerror = () => {
        setIsCompressing(false);
        alert('Could not process image file');
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleUrlApply = () => {
    if (urlInput.trim()) {
      onChange(urlInput.trim());
    }
  };

  const handleClear = () => {
    onChange('');
    setUrlInput('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const hasImage = Boolean(value && value.trim());

  return (
    <div className="space-y-2" id={`${idPrefix}-container`}>
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-xs font-bold text-slate-800">
            {label}
          </label>
          {sublabel && <p className="text-[11px] text-slate-500">{sublabel}</p>}
        </div>

        {/* Upload Mode Switcher */}
        {!hasImage && (
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                mode === 'upload' ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
              id={`${idPrefix}-tab-file`}
            >
              Upload Photo
            </button>
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                mode === 'url' ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
              id={`${idPrefix}-tab-url`}
            >
              Web Link
            </button>
          </div>
        )}
      </div>

      {/* Image Preview if selected */}
      {hasImage ? (
        <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-slate-100 group shadow-xs">
          <div className={`${aspectRatio === 'square' ? 'h-36 w-36 mx-auto' : 'h-36 w-full'} overflow-hidden flex items-center justify-center bg-slate-900/5`}>
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Remove / Change actions overlay */}
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-transform hover:scale-105 cursor-pointer"
              title="Remove Photo"
              id={`${idPrefix}-btn-remove`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 bg-white/95 backdrop-blur-xs border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              Photo Attached
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer underline"
            >
              Change Photo
            </button>
          </div>
        </div>
      ) : (
        <>
          {mode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                dragOver
                  ? 'border-blue-500 bg-blue-50/80 scale-[0.99]'
                  : 'border-slate-300 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/30'
              }`}
              id={`${idPrefix}-dropzone`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id={`${idPrefix}-file-input`}
              />

              <div className="flex flex-col items-center justify-center space-y-1.5">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                  {isCompressing ? (
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {isCompressing ? 'Optimizing Image...' : 'Click to Upload or Drag Photo'}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    JPG, PNG, WEBP from Camera or Device gallery (Optional)
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
                    id={`${idPrefix}-url-input`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUrlApply}
                  disabled={!urlInput.trim()}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  id={`${idPrefix}-btn-apply-url`}
                >
                  Attach
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
