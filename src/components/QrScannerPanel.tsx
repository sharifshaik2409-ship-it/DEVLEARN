import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, RefreshCw, ShieldAlert } from 'lucide-react';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

function extractCertificateId(raw: string): string {
  const txt = String(raw || '').trim();
  // Match full verification URL containing /verify-certificate/<ID>
  const urlMatch = txt.match(/verify-certificate\/([A-Za-z0-9\-_]+)/i);
  if (urlMatch?.[1]) return urlMatch[1].toUpperCase();
  // Match standard certificate numbers directly
  const idMatch = txt.match(/\b((?:NXR|DEVL)-[A-Z0-9]+-\d{4}-\d{4,6})\b/i);
  if (idMatch?.[1]) return idMatch[1].toUpperCase();
  return txt.toUpperCase();
}

export function QrScannerPanel({
  onDetected,
}: {
  onDetected: (certificateId: string, rawValue: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(true);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setHasCamera(false);
    }
    return () => stopCamera();
  }, [stopCamera]);

  const startScanner = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setError(null);
      detectedRef.current = false;

      if (!navigator.mediaDevices?.getUserMedia) {
        setHasCamera(false);
        setError('Camera access is not supported in this browser. Use manual Certificate ID entry instead.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          stopCamera();
          return;
        }
        video.srcObject = stream;
        await video.play();
        setScanning(true);

        const DetectorCtor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
        let detector: BarcodeDetectorLike | null = null;
        if (DetectorCtor) {
          try {
            detector = new DetectorCtor({ formats: ['qr_code'] });
          } catch {
            detector = null;
          }
        }

        const scanLoop = async () => {
          if (detectedRef.current || !videoRef.current || !streamRef.current) return;
          const v = videoRef.current;
          if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            // Method A: Native hardware-accelerated BarcodeDetector when available
            if (detector) {
              try {
                const hits = await detector.detect(v);
                if (hits[0]?.rawValue) {
                  detectedRef.current = true;
                  const raw = hits[0].rawValue;
                  stopCamera();
                  onDetected(extractCertificateId(raw), raw);
                  return;
                }
              } catch {
                // Fall back to jsQR silently
              }
            }

            // Method B: Pure JS jsQR fallback (works on iOS Safari, Firefox & older browsers)
            const canvas = canvasRef.current;
            if (canvas) {
              const w = Math.min(480, v.videoWidth);
              const h = Math.round((v.videoHeight / v.videoWidth) * w);
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, w, h);
                const img = ctx.getImageData(0, 0, w, h);
                const code = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
                if (code?.data) {
                  detectedRef.current = true;
                  stopCamera();
                  onDetected(extractCertificateId(code.data), code.data);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(() => {
            void scanLoop();
          });
        };

        rafRef.current = requestAnimationFrame(() => {
          void scanLoop();
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/Permission|NotAllowed|denied/i.test(msg)) {
          setError('Camera permission was denied. Allow camera access in your browser settings or verify manually by Certificate ID.');
        } else if (/NotFound|device/i.test(msg)) {
          setError('No camera was detected on this device. Please enter the Certificate ID manually below.');
        } else {
          setError('Unable to start camera scanner. Please enter the Certificate ID manually below.');
        }
        stopCamera();
      }
    },
    [onDetected, stopCamera]
  );

  const toggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (scanning) {
      void startScanner(next);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D1126] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Camera className="w-4 h-4 text-indigo-600 dark:text-cyan-300" />
          <span>Scan Certificate QR Code</span>
        </div>
        <div className="flex items-center gap-2">
          {scanning && (
            <button
              type="button"
              onClick={toggleFacing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {facingMode === 'environment' ? 'Rear' : 'Front'} Camera
            </button>
          )}
          <button
            type="button"
            onClick={() => (scanning ? stopCamera() : void startScanner(facingMode))}
            disabled={!hasCamera}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
              scanning
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-indigo-600 dark:bg-violet-600 text-white hover:brightness-110'
            }`}
          >
            {scanning ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
            {scanning ? 'Stop Camera' : 'Start QR Scanner'}
          </button>
        </div>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-[16/10] sm:aspect-[16/8] max-h-72 flex items-center justify-center border border-slate-300 dark:border-white/10">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${scanning ? 'block' : 'hidden'}`}
        />
        <canvas ref={canvasRef} className="hidden" />
        {scanning ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl border-2 border-cyan-300/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
          </div>
        ) : (
          <div className="text-center px-4 space-y-1.5 text-slate-300">
            <Camera className="w-8 h-8 mx-auto text-slate-500" />
            <p className="text-xs font-medium">
              Tap <strong className="text-white">Start QR Scanner</strong> and point your camera at any NEXORA or historical DEVLEARN certificate QR code.
            </p>
            <p className="text-[11px] text-slate-400">
              Camera video stays on your device and is never uploaded.
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
