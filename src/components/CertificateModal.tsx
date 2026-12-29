import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Calendar, CheckCircle2, Code2, Copy, Download, Link2, Printer, Shield, Trophy, X } from 'lucide-react';

export interface CertificateRecord {
  id?: string;
  certificateNumber: string;
  certificateType: 'round_1' | 'round_2' | 'round_3' | 'full';
  courseName: string;
  domainName: string;
  certificateName: string;
  completionDate: string;
  completionTimeIst?: string;
  issueDateIst?: string;
  round1Score?: string;
  round2Score?: string;
  round3Score?: string;
  singleRoundScore?: string;
  singleRoundQuestions?: number;
  verificationStatus: 'valid' | 'revoked';
  authorizedSignature: string;
  issuingPlatform?: string;
  achievementLevel?: string;
  percentage?: number;
  publicConsent?: boolean;
}

export function CertificateModal({
  certificate,
  onClose,
  onToast,
}: {
  certificate: CertificateRecord;
  onClose: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const verifyUrl = `${window.location.origin}/#/verify-certificate/${certificate.certificateNumber}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 140,
      color: { dark: '#0B0B2E', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const isFull = certificate.certificateType === 'full';
  const roundLabel =
    certificate.certificateType === 'round_1'
      ? 'Round 1 – Beginner'
      : certificate.certificateType === 'round_2'
      ? 'Round 2 – Intermediate'
      : 'Round 3 – Advanced';
  const roundMcqs =
    certificate.singleRoundQuestions ||
    (certificate.certificateType === 'round_1' ? 20 : certificate.certificateType === 'round_2' ? 25 : 50);

  const brandName = (certificate.issuingPlatform || 'DEVLEARN').toUpperCase();
  const displayDate = certificate.issueDateIst || certificate.completionDate;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      onToast('Official verification URL copied to clipboard.', 'success');
    } catch {
      onToast('Unable to copy link automatically.', 'info');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      onToast('Generating official A4 landscape PDF with embedded QR code...', 'info');
      const res = await fetch(`/api/certificates/${encodeURIComponent(certificate.certificateNumber)}/pdf`);
      if (!res.ok) throw new Error('PDF generation failed');
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') || '';
      const fnMatch = cd.match(/filename="([^"]+)"/i);
      const fileName = fnMatch?.[1] || `${certificate.certificateNumber}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast(`Downloaded ${fileName}`, 'success');
    } catch {
      onToast('Falling back to browser print dialog — choose Save as PDF (Landscape).', 'info');
      window.setTimeout(() => window.print(), 200);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl space-y-4">
        {/* Action Bar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#10142A] border border-white/15 text-white">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Award className="w-4 h-4 text-amber-300" />
            <span>{certificate.certificateNumber}</span>
            <span
              className={`px-2 py-0.5 rounded border text-[10px] ${
                certificate.verificationStatus === 'valid'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-orange-500/20 text-orange-300 border-orange-400/40'
              }`}
            >
              {certificate.verificationStatus === 'valid' ? 'Valid' : 'Revoked'}
            </span>
            {certificate.achievementLevel && (
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/40 text-[10px]">
                {certificate.achievementLevel}
              </span>
            )}
            {certificate.publicConsent === false && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-500/20 text-slate-300 border border-slate-400/30 text-[10px]">
                <Shield className="w-2.5 h-2.5" /> Name Masked on Public QR
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Share Link
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/40 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Sheet (preserves historical DEVLEARN certs; brands new certs as NEXORA) */}
        <div
          className="print-certificate-sheet relative bg-white text-[#0E1032] aspect-[297/210] w-full rounded-xl overflow-hidden shadow-[0_25px_80px_-20px_rgba(0,0,0,0.75)] select-text"
          style={{ minHeight: '420px' }}
        >
          {/* Corner Royal Purple & Gold Wave SVGs */}
          <svg className="pointer-events-none absolute top-0 left-0 w-56 h-36" viewBox="0 0 220 140" aria-hidden="true">
            <path d="M0 0 H220 C140 20 80 50 0 135 Z" fill="#1E0868" />
            <path d="M0 0 H180 C115 24 65 52 0 115 Z" fill="#6D28D9" />
            <path d="M0 0 H165 C105 20 55 48 0 102" fill="none" stroke="#D4AF37" strokeWidth="4" />
          </svg>
          <svg className="pointer-events-none absolute bottom-0 right-0 w-64 h-40" viewBox="0 0 260 160" aria-hidden="true">
            <path d="M260 160 H0 C100 145 180 100 260 0 Z" fill="#1E0868" />
            <path d="M260 160 H50 C140 135 200 95 260 22 Z" fill="#7C3AED" />
            <path d="M260 160 H35 C128 138 192 94 260 14" fill="none" stroke="#D4AF37" strokeWidth="4" />
          </svg>

          {/* Subtle Decorative Side Arcs */}
          <div className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-52 h-80 rounded-full border border-indigo-200/70" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-52 h-80 rounded-full border border-indigo-200/70" aria-hidden="true" />

          {/* Gold Inner Frame Border */}
          <div className="absolute inset-2.5 sm:inset-3.5 border-2 border-[#C89B2D] rounded-lg pointer-events-none" />

          {/* Main Certificate Content */}
          <div className="relative z-10 h-full px-6 sm:px-12 py-5 sm:py-7 flex flex-col justify-between items-center text-center">
            {/* Top Row: Left Program Badge · Center Brand · Right Gold Rosette Seal */}
            <div className="w-full flex items-start justify-between">
              <div className="hidden sm:flex flex-col items-center justify-center w-24 text-center pt-1">
                <div className="text-[11px] font-bold leading-tight text-[#1E144F] border-x-2 border-amber-500/80 px-2 py-1 rounded-full">
                  Skill<br />Assessment<br />Program
                </div>
                <span className="text-[10px] text-amber-500 tracking-widest mt-0.5">★★★</span>
              </div>

              <div className="mx-auto space-y-0.5">
                <div className="inline-flex items-center gap-2">
                  <Code2 className="w-7 h-7 sm:w-8 sm:h-8 text-[#7C3AED]" />
                  <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                    <span className="text-[#0E1032]">{brandName.slice(0, 3)}</span>
                    <span className="text-[#4F46E5]">{brandName.slice(3)}</span>
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs font-semibold text-[#1E1E3F] tracking-wide uppercase">
                  {brandName === 'NEXORA' ? 'The Next Step Starts Here.' : 'Learn · Practice · Test · Get Certified'}
                </p>
              </div>

              {/* Right Gold Rosette Seal */}
              <div className="hidden sm:flex flex-col items-center shrink-0">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 p-1 shadow-md flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-[#150E4F] border-2 border-amber-300 flex items-center justify-center">
                    <Code2 className="w-6 h-6 text-amber-300" />
                  </div>
                </div>
                <div className="flex gap-1 -mt-2">
                  <span className="w-3 h-7 bg-violet-700 -rotate-12 rounded-b-sm" />
                  <span className="w-3 h-7 bg-violet-800 rotate-12 rounded-b-sm" />
                </div>
              </div>
            </div>

            {/* Official Title */}
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-3xl font-extrabold tracking-wide text-[#0E1032] leading-tight">
                {brandName}
                <span className="block text-base sm:text-2xl text-[#1D0F5B]">
                  SKILL ASSESSMENT CERTIFICATE
                </span>
              </h2>
              <div className="inline-block px-7 py-1 bg-gradient-to-r from-[#B8891F] via-[#F2D16B] to-[#B8891F] text-[#0E1032] font-bold text-xs sm:text-sm rounded-sm shadow-sm">
                {certificate.achievementLevel
                  ? `${isFull ? 'Certificate of Completion' : 'Round Completion'} · ${certificate.achievementLevel}`
                  : isFull
                  ? 'Certificate of Completion'
                  : 'Round Completion Certificate'}
              </div>
            </div>

            {/* Recipient Name */}
            <div className="space-y-1 w-full max-w-2xl">
              <p className="text-xs sm:text-sm text-[#1E1E3F]">
                {isFull ? 'This certificate is awarded to' : 'This is to certify that'}
              </p>
              <p className="font-signature text-4xl sm:text-6xl text-[#0D0E42] leading-none py-1">
                {certificate.certificateName}
              </p>
              <div className="flex items-center justify-center gap-2">
                <span className="h-[1.5px] w-28 sm:w-44 bg-gradient-to-r from-transparent to-[#C89B2D]" />
                <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                <span className="h-[1.5px] w-28 sm:w-44 bg-gradient-to-l from-transparent to-[#C89B2D]" />
              </div>
              <p className="text-[11px] sm:text-xs text-[#222544] pt-0.5">
                {isFull
                  ? `for successfully completing all three levels of the ${brandName} assessment in`
                  : `has successfully completed the assessment of an individual round on ${brandName}.`}
              </p>
            </div>

            {/* Course & Domain Pill */}
            <div className="px-6 py-2 rounded-full bg-[#F1EBFF] border border-[#C89B2D]/70 inline-flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
              <span className="font-display text-sm sm:text-lg font-extrabold text-[#120D47]">
                {certificate.courseName}
              </span>
              <span className="hidden sm:inline text-violet-400">|</span>
              <span className="text-[11px] sm:text-xs font-semibold text-[#2E2564]">
                Domain: {certificate.domainName}
              </span>
            </div>

            {/* Round Score Box */}
            {isFull ? (
              <div className="w-full max-w-3xl space-y-2">
                <div className="grid grid-cols-3 gap-2 sm:gap-4 px-4 py-2.5 rounded-xl bg-[#EEF0FA] border border-indigo-200/80 text-[10px] sm:text-xs">
                  <div>
                    <p className="font-bold text-[#10123A] flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Round 1 – Beginner
                    </p>
                    <p className="text-[10px] text-slate-600">20 MCQs · Passed</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-violet-200/90 text-[#1D0F5B] font-bold">
                      {certificate.round1Score || 'PASSED'}
                    </span>
                  </div>
                  <div className="border-x border-indigo-200">
                    <p className="font-bold text-[#10123A] flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Round 2 – Intermediate
                    </p>
                    <p className="text-[10px] text-slate-600">25 MCQs · Passed</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-violet-200/90 text-[#1D0F5B] font-bold">
                      {certificate.round2Score || 'PASSED'}
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-[#10123A] flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Round 3 – Advanced
                    </p>
                    <p className="text-[10px] text-slate-600">50 MCQs · Passed</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-violet-200/90 text-[#1D0F5B] font-bold">
                      {certificate.round3Score || 'PASSED'}
                    </span>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-5 py-1 rounded-full bg-[#FFF7DC] border border-[#C89B2D] text-xs font-extrabold">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>Final Result:</span>
                  <span className="text-emerald-700">PASSED</span>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-3xl px-4 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#2A0E78] via-[#4C1D95] to-[#2A0E78] border border-[#D4AF37]/80 text-white grid grid-cols-2 sm:grid-cols-4 items-center gap-2 text-xs">
                <div>
                  <p className="text-[10px] text-amber-200 uppercase">Round Completed</p>
                  <p className="font-bold text-xs sm:text-sm">{roundLabel}</p>
                </div>
                <div className="border-l border-white/20 pl-2">
                  <p className="text-[10px] text-violet-200 uppercase">Round Details</p>
                  <p className="font-bold">{roundMcqs} MCQs</p>
                </div>
                <div className="sm:border-l border-white/20 sm:pl-2">
                  <p className="text-[10px] text-violet-200 uppercase">Your Score</p>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#1E0868] font-bold text-[11px]">
                    {certificate.singleRoundScore || 'PASSED'}
                  </span>
                </div>
                <div className="flex justify-center">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 border border-amber-300 text-white font-extrabold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> PASSED
                  </span>
                </div>
              </div>
            )}

            {/* Footer: QR · Date · Certificate ID · Authorized Signature */}
            <div className="w-full flex items-end justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5 text-left">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR verification code for ${certificate.certificateNumber}`}
                    className="w-14 h-14 sm:w-16 sm:h-16 border border-slate-200 rounded-md bg-white p-0.5"
                  />
                ) : (
                  <div className="w-14 h-14 border border-slate-300 rounded-md bg-slate-100" />
                )}
                <div className="text-[10px] leading-snug">
                  <p className="font-bold text-[#1B1259]">Verify Certificate</p>
                  <p className="text-indigo-700 flex items-center gap-1 font-mono">
                    <Link2 className="w-2.5 h-2.5" /> Scan QR or verify online
                  </p>
                </div>
              </div>

              <div className="hidden md:flex items-center gap-5 text-[10px] sm:text-xs text-left border-x border-slate-200 px-5">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1B1259]" />
                  <div>
                    <p className="text-[10px] text-slate-500">Issued On (IST)</p>
                    <p className="font-bold text-[#0E1032]">{displayDate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#1B1259]" />
                  <div>
                    <p className="text-[10px] text-slate-500">Certificate ID</p>
                    <p className="font-bold font-mono text-[#0E1032]">{certificate.certificateNumber}</p>
                  </div>
                </div>
              </div>

              <div className="text-center min-w-[140px]">
                <p className="font-signature text-2xl sm:text-3xl text-[#0E1032] leading-none">
                  {certificate.authorizedSignature || 'Sharif Shaik'}
                </p>
                <div className="border-t border-[#C89B2D] mt-1 pt-0.5">
                  <p className="text-[11px] font-bold text-[#0E1032]">
                    {certificate.authorizedSignature || 'Sharif Shaik'}
                  </p>
                  <p className="text-[9px] text-slate-600 leading-tight">
                    Founder &amp; Program Director · {brandName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
