import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  Download,
  Printer,
  Copy,
  Check,
  MessageCircle,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Building2,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { api } from '../../utils/api';
import type { Chamber } from '../../types/index';

interface Props {
  isOpen: boolean;
  chamber: Chamber | null;
  onClose: () => void;
}

export const AdminChamberQrModal: React.FC<Props> = ({ isOpen, chamber, onClose }) => {
  const [qrData, setQrData] = useState<{
    publicUrl: string;
    qrCodeDataUrl: string;
    slug: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && chamber?.id) {
      loadQrData();
    } else {
      setQrData(null);
      setErrorMessage('');
    }
  }, [isOpen, chamber?.id]);

  const loadQrData = async () => {
    if (!chamber) return;
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await api.getAdminChamberQr(chamber.id);
      if (res.success) {
        setQrData({
          publicUrl: res.publicUrl,
          qrCodeDataUrl: res.qrCodeDataUrl,
          slug: res.slug,
        });
      } else {
        setErrorMessage('Failed to load authenticated QR data.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Access denied or server error loading QR.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    const url = qrData?.publicUrl || (chamber?.slug ? `https://tokennow.in/chamber/${chamber.slug}` : '');
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownload = async (format: 'png' | 'svg') => {
    if (!chamber) return;
    setIsDownloading(true);
    try {
      await api.downloadAdminChamberQr(chamber.id, qrData?.slug || chamber.slug, format);
    } catch (err: any) {
      setErrorMessage(err.message || `Failed to download ${format.toUpperCase()}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!chamber) return;
    setIsRegenerating(true);
    try {
      const res = await api.adminRegenerateChamberQr(chamber.id);
      if (res.success) {
        setQrData({
          publicUrl: res.qrPublicUrl,
          qrCodeDataUrl: res.qrCodeDataUrl,
          slug: chamber.slug,
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to regenerate QR code');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handlePrint = async () => {
    if (!chamber || !qrData?.qrCodeDataUrl) return;

    // Log the print action to audit logs
    api.logAdminChamberQrPrint(chamber.id);

    const publicUrl = qrData.publicUrl;
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>TokenNow Standee - ${chamber.name}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              background-color: #ffffff;
              color: #0f172a;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              padding: 20px;
            }
            .poster-card {
              width: 100%;
              max-width: 480px;
              border: 3px solid #1e293b;
              border-radius: 28px;
              padding: 36px 28px;
              text-align: center;
              background: #ffffff;
            }
            .brand-header {
              font-size: 26px;
              font-weight: 900;
              letter-spacing: 2px;
              color: #2563eb;
              text-transform: uppercase;
              margin-bottom: 4px;
            }
            .brand-sub {
              font-size: 14px;
              font-weight: 800;
              letter-spacing: 1px;
              color: #0f172a;
              text-transform: uppercase;
              margin-bottom: 24px;
            }
            .chamber-title-box {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 16px;
              padding: 14px 16px;
              margin-bottom: 24px;
            }
            .chamber-name {
              font-size: 22px;
              font-weight: 800;
              color: #0f172a;
              line-height: 1.3;
            }
            .chamber-area {
              font-size: 13px;
              color: #64748b;
              margin-top: 4px;
              font-weight: 600;
            }
            .qr-wrapper {
              display: inline-block;
              padding: 18px;
              border: 2px solid #0f172a;
              border-radius: 22px;
              background: #ffffff;
              margin-bottom: 24px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            }
            .qr-wrapper img {
              display: block;
              width: 250px;
              height: 250px;
            }
            .scan-instructions {
              text-align: left;
              max-width: 320px;
              margin: 0 auto 24px auto;
              background: #f1f5f9;
              padding: 16px 20px;
              border-radius: 16px;
            }
            .scan-header {
              font-size: 14px;
              font-weight: 800;
              color: #0f172a;
              margin-bottom: 8px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .scan-list {
              list-style: none;
              font-size: 13px;
              color: #334155;
              line-height: 1.6;
              font-weight: 600;
            }
            .scan-list li {
              display: flex;
              align-items: center;
              gap: 6px;
            }
            .checkmark {
              color: #16a34a;
              font-weight: 900;
            }
            .public-url {
              font-family: monospace;
              font-size: 12px;
              font-weight: 700;
              color: #2563eb;
              word-break: break-all;
              margin-bottom: 16px;
            }
            .footer-tag {
              font-size: 11px;
              color: #94a3b8;
              font-weight: 600;
              letter-spacing: 0.5px;
            }
          </style>
        </head>
        <body>
          <div class="poster-card">
            <div class="brand-header">TOKENNOW</div>
            <div class="brand-sub">BOOK YOUR DOCTOR TOKEN</div>

            <div class="chamber-title-box">
              <div class="chamber-name">${chamber.name}</div>
              <div class="chamber-area">${chamber.area || ''} ${chamber.city ? '• ' + chamber.city : ''}</div>
            </div>

            <div class="qr-wrapper">
              <img src="${qrData.qrCodeDataUrl}" alt="Scan QR Code" />
            </div>

            <div class="scan-instructions">
              <div class="scan-header">Scan with phone camera to:</div>
              <ul class="scan-list">
                <li><span class="checkmark">✓</span> Book Doctor Token</li>
                <li><span class="checkmark">✓</span> Check Doctor Availability</li>
                <li><span class="checkmark">✓</span> Track Live Queue Online</li>
              </ul>
            </div>

            <div class="public-url">${publicUrl}</div>
            <div class="footer-tag">Official TokenNow Clinic Counter QR Standee</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleWhatsAppShare = () => {
    if (!chamber) return;
    const cleanSlug = qrData?.slug || chamber.slug;
    const publicUrl = `https://tokennow.in/chamber/${cleanSlug}`;
    const text = encodeURIComponent(
      `Book your doctor token at ${chamber.name} on TokenNow.\n\nCheck doctor availability, book your token and track your queue live:\n${publicUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  if (!isOpen || !chamber) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150"
      id="modal-admin-chamber-qr"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">QR Code Management</h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-md uppercase tracking-wider">
                  Super Admin
                </span>
              </div>
              <p className="text-xs text-slate-400">Protected chamber counter QR & canonical URL</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            id="btn-close-admin-qr-modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Chamber Identification Card */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Target Chamber</span>
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                Active ID: {chamber.id}
              </span>
            </div>
            <h4 className="text-base font-black text-slate-900">{chamber.name}</h4>
            <p className="text-xs text-slate-600">
              {chamber.area} {chamber.city ? `• ${chamber.city}` : ''}
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-semibold">Generating secure admin QR preview...</p>
            </div>
          ) : qrData ? (
            <div className="space-y-6">
              {/* Public Chamber URL Bar */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Public Chamber URL
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 truncate select-all">
                    {qrData.publicUrl}
                  </div>
                  <button
                    onClick={handleCopy}
                    className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                    id="btn-admin-copy-url"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={handleWhatsAppShare}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                    title="Share canonical link via WhatsApp"
                    id="btn-admin-whatsapp-share"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Sharing always transmits strictly the public URL. No patient or private data is ever included.
                </p>
              </div>

              {/* QR Preview Block */}
              <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <div
                  ref={printAreaRef}
                  className="p-3 bg-white border-2 border-slate-900 rounded-2xl shadow-md flex items-center justify-center"
                >
                  <img
                    src={qrData.qrCodeDataUrl}
                    alt={`${chamber.name} QR Code`}
                    className="w-44 h-44 sm:w-48 sm:h-48 object-contain"
                  />
                </div>

                <div className="text-center space-y-1">
                  <span className="text-xs font-black text-slate-900 block">High-Resolution Standee QR</span>
                  <span className="text-[11px] text-slate-500 block">
                    Points strictly to: <span className="font-mono text-blue-600 font-bold">{qrData.publicUrl}</span>
                  </span>
                </div>

                {/* Regenerate Button */}
                <button
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                  id="btn-admin-regenerate-qr"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
                  <span>{isRegenerating ? 'Refreshing QR Code...' : 'Regenerate QR Image'}</span>
                </button>
              </div>

              {/* Action Buttons Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => handleDownload('png')}
                  disabled={isDownloading}
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
                  id="btn-admin-download-png"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>

                <button
                  onClick={() => handleDownload('svg')}
                  disabled={isDownloading}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  id="btn-admin-download-svg"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Download SVG</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  id="btn-admin-print-poster"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-400" />
                  <span>Print Standee</span>
                </button>
              </div>

              {/* Security Badge */}
              <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-xl flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-[11px] text-slate-600 leading-relaxed">
                  <span className="font-bold text-slate-800 block">Strict QR Access Policy Active</span>
                  <span>
                    Only authenticated Super Admins can preview, download, or print clinic QR codes. Patients, doctors,
                    and chamber owners cannot access QR assets.
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
