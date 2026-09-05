import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Camera,
  Upload,
  Link2,
  Check,
  CheckCircle2,
  Building2,
  Sparkles,
  Image as ImageIcon,
  Loader2,
  Eye
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Chamber } from '../../types';

interface Props {
  isOpen: boolean;
  chamber: Chamber | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const CLINIC_PRESETS = [
  {
    id: 'preset-1',
    name: 'Modern Polyclinic',
    category: 'Exterior & Entrance',
    url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-2',
    name: 'Doctor Chamber',
    category: 'Consultation Room',
    url: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-3',
    name: 'Clinic Reception',
    category: 'Waiting Area',
    url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-4',
    name: 'Diagnostic Care',
    category: 'Health Lounge',
    url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-5',
    name: 'Medical Center',
    category: 'Modern Facade',
    url: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-6',
    name: 'Family Health Clinic',
    category: 'Care Center',
    url: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=800&auto=format&fit=crop&q=80',
  },
];

export const ChamberPhotoModal: React.FC<Props> = ({ isOpen, chamber, onClose, onSuccess }) => {
  const { refreshData, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<'upload' | 'presets' | 'url'>('upload');
  const [photoUrl, setPhotoUrl] = useState<string>(chamber?.imageUrl || chamber?.photoUrl || '');
  const [urlInput, setUrlInput] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync when chamber changes
  React.useEffect(() => {
    if (chamber) {
      setPhotoUrl(chamber.imageUrl || chamber.photoUrl || '');
    }
  }, [chamber]);

  if (!isOpen || !chamber) return null;

  // Process & compress file to web-safe optimized JPEG
  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Invalid File', 'Please select an image file (JPG, PNG, WEBP)', 'warning');
      return;
    }

    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDimension = 900;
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
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.84);
          setPhotoUrl(compressedDataUrl);
        } else {
          setPhotoUrl(e.target?.result as string);
        }
        setIsCompressing(false);
      };
      img.onerror = () => {
        setIsCompressing(false);
        showToast('Processing Error', 'Could not read this image file. Please try another.', 'error');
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

  const handleApplyUrl = () => {
    if (urlInput.trim()) {
      setPhotoUrl(urlInput.trim());
      setUrlInput('');
    }
  };

  const handleSavePhoto = async () => {
    setIsSaving(true);
    try {
      const updated = await api.updateChamber(chamber.id, {
        imageUrl: photoUrl.trim() || '',
        photoUrl: photoUrl.trim() || '',
      });

      if (updated) {
        showToast('Profile Photo Updated', `Chamber photo for ${chamber.name} has been updated successfully!`, 'success');
        await refreshData();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      showToast('Save Error', err instanceof Error ? err.message : 'Failed to update chamber photo', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm"
        id="chamber-photo-modal-overlay"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="chamber-photo-modal-content"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black leading-tight">
                  Update Chamber Photo
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[240px] sm:max-w-xs">
                  {chamber.name} ({chamber.area})
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              id="btn-close-chamber-photo-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
            {/* Live Preview Card */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>How Patients Will See It</span>
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-100 aspect-video shadow-xs flex items-center justify-center">
                {photoUrl ? (
                  <>
                    <img
                      src={photoUrl}
                      alt={chamber.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-3 right-3 text-white pointer-events-none">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-emerald-500 text-slate-950">
                          Verified Clinic
                        </span>
                        <span className="text-xs text-slate-200 font-medium">{chamber.area}</span>
                      </div>
                      <h4 className="font-black text-sm sm:text-base leading-snug drop-shadow">
                        {chamber.name}
                      </h4>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-200 text-slate-400 flex items-center justify-center">
                      <Building2 className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700">No profile photo set</p>
                      <p className="text-[11px] text-slate-500">
                        Upload a clinic signboard, reception, or select a preset below
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="p-1 bg-slate-100 rounded-2xl flex items-center gap-1 border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Device / Camera</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('presets')}
                className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'presets'
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Clinic Presets</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('url')}
                className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'url'
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Web URL</span>
              </button>
            </div>

            {/* Tab 1: Device Upload / Camera */}
            {activeTab === 'upload' && (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="chamber-photo-file-input"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50/80 rounded-2xl p-6 text-center cursor-pointer transition-all space-y-3 group"
                >
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform">
                    {isCompressing ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Camera className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-slate-900">
                      {isCompressing ? 'Optimizing photo...' : 'Take Photo or Choose from Gallery'}
                    </h5>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Supports phone camera, JPG, PNG or WEBP photos
                    </p>
                  </div>
                  <button
                    type="button"
                    className="px-4 py-2 bg-white text-blue-700 border border-blue-200 rounded-xl text-xs font-black shadow-2xs group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select Photo File</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: Clinic Presets */}
            {activeTab === 'presets' && (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600">
                  Don’t have a photo ready? Select one of our curated high-definition clinic photos:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CLINIC_PRESETS.map((preset) => {
                    const isSelected = photoUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPhotoUrl(preset.url)}
                        className={`group relative rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-blue-600 ring-2 ring-blue-400'
                            : 'border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="h-20 w-full overflow-hidden bg-slate-100">
                          <img
                            src={preset.url}
                            alt={preset.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="p-1.5 bg-white">
                          <p className="text-[11px] font-bold text-slate-900 truncate">
                            {preset.name}
                          </p>
                          <p className="text-[9px] text-slate-500 truncate">
                            {preset.category}
                          </p>
                        </div>
                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center shadow">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 3: Web Link */}
            {activeTab === 'url' && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Paste Image Web URL</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://example.com/clinic-signboard.jpg"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    disabled={!urlInput.trim()}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSavePhoto}
              disabled={isSaving || isCompressing}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/25 flex items-center gap-2 cursor-pointer"
              id="btn-save-chamber-photo"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Chamber Photo</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
