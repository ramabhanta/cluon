import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  Bot,
  Send,
  MapPin,
  Phone,
  RotateCcw,
  Lock,
  Camera,
  Upload,
  KeyRound,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  FileCheck2,
  FileText,
  ShieldAlert as ShieldWarn,
} from 'lucide-react';
import {
  verifyOwnership,
  verifyWithPhoto,
  verifyDocumentProof,
  uploadImageToStorage,
} from '../lib/api';
import {
  isHighValueAsset,
  getCategoryFallbackImage,
  extractPhoneNumber,
} from '../lib/constants';
import { downloadRecoveryReceipt } from '../lib/receipt';
import QrCodeSvg from './QrCodeSvg';

export default function InterrogationModal({
  isOpen,
  target, // { foundItem, lostItem, questions, matchScore, initialMethod }
  onClose,
  userEmail,
  userProfile,
  strictMode = false,
  onVerifiedSuccess,
  addToast,
}) {
  const [method, setMethod] = useState('qa'); // 'qa' | 'photo' | 'document' | 'spot'
  const [answers, setAnswers] = useState(['', '']);
  const [proofPhotoUrl, setProofPhotoUrl] = useState('');
  const [docPhotoUrl, setDocPhotoUrl] = useState('');
  const [deviceDetails, setDeviceDetails] = useState('');
  const [uploading, setUploading] = useState(false);
  const [userNote, setUserNote] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);

  const photoFileRef = useRef(null);
  const docFileRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMethod(target?.initialMethod || 'qa');
      setAnswers(['', '']);
      setProofPhotoUrl('');
      setDocPhotoUrl('');
      setDeviceDetails('');
      setUserNote('');
      setResult(null);
      setVerifying(false);
      setUploading(false);
    }
  }, [isOpen, target?.foundItem?.id, target?.initialMethod]);

  if (!isOpen || !target?.foundItem) return null;

  const { foundItem, lostItem = null, questions = [], matchScore = 88 } = target;
  const highValue = isHighValueAsset(foundItem);

  const qList =
    questions.length >= 2
      ? questions.slice(0, 2)
      : [
          'Describe any distinctive sticker, engraving, or physical mark on this item.',
          'What accessory, charm, or inner detail uniquely identifies your item?',
        ];

  const fireConfetti = () => {
    try {
      confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.55 },
        colors: ['#00F0FF', '#10B981', '#ffffff'],
      });
    } catch {
      // Ignore if canvas unavailable
    }
  };

  const handleSuccessResponse = (resp) => {
    setResult(resp);
    fireConfetti();
    addToast({
      type: 'success',
      title: resp.requires_spot_check
        ? 'Digital Proof Verified — Spot Check Required'
        : 'Ownership Verified!',
      message: `Receipt ${resp.receipt_id || ''} · Token ${resp.recovery_code} unlocked.`,
    });
    onVerifiedSuccess(resp);
  };

  const handleQaSubmit = async (e) => {
    e.preventDefault();
    if (!answers[0].trim() && !answers[1].trim() && !proofPhotoUrl) {
      addToast({
        type: 'error',
        title: 'Proof Required',
        message: 'Provide simple details, upload a photo/bill proof, or switch to Spot Verification.',
      });
      return;
    }

    setVerifying(true);
    try {
      const resp = await verifyOwnership({
        foundItemId: foundItem.id,
        lostItemId: lostItem?.id || null,
        questions: qList,
        answers,
        verificationPhotoUrl: proofPhotoUrl || null,
        matchScore,
        userEmail,
        claimantName: userProfile?.fullName,
        claimantPhone: userProfile?.phone,
        claimantRole: userProfile?.role,
        strictMode,
      });

      if (resp.verified) {
        handleSuccessResponse(resp);
      } else {
        setResult(resp);
        addToast({
          type: 'error',
          title: `Score ${resp.confidence}% (< 80% Threshold)`,
          message: highValue
            ? 'Try Bill/Document Proof, Selfie Proof, or Spot Verification.'
            : 'Add a basic color/brand clue, Selfie Proof, or Spot Verification.',
        });
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Verification Error', message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleUploadImage = async (file, setter, label) => {
    if (!file || !file.type.startsWith('image/')) {
      addToast({
        type: 'error',
        title: 'Invalid File',
        message: 'Please select an image file (PNG, JPG, WebP).',
      });
      return;
    }
    setUploading(true);
    try {
      const { url } = await uploadImageToStorage(file);
      setter(url);
      addToast({
        type: 'ai',
        title: `${label} Ready`,
        message: 'Uploaded to cluon-images. Submit to run Gemini Vision check.',
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Upload Failed', message: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoSubmit = async (e) => {
    e.preventDefault();
    if (!proofPhotoUrl) {
      addToast({
        type: 'error',
        title: 'Photo Required',
        message: 'Upload a photo or selfie with your item first.',
      });
      return;
    }

    setVerifying(true);
    try {
      const resp = await verifyWithPhoto({
        foundItemId: foundItem.id,
        lostItemId: lostItem?.id || null,
        verificationPhotoUrl: proofPhotoUrl,
        userNote,
        matchScore,
        userEmail,
        claimantName: userProfile?.fullName,
        claimantPhone: userProfile?.phone,
        claimantRole: userProfile?.role,
      });

      if (resp.verified) {
        handleSuccessResponse(resp);
      } else {
        setResult(resp);
        addToast({
          type: 'error',
          title: `Visual Match ${resp.confidence}% (< 80%)`,
          message: 'Try Bill/Document Proof or Spot Verification.',
        });
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Photo Match Error', message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleDocumentSubmit = async (e) => {
    e.preventDefault();
    if (!docPhotoUrl && !deviceDetails.trim()) {
      addToast({
        type: 'error',
        title: 'Document or Serial Required',
        message: 'Upload a Purchase Bill / Warranty / Box IMEI photo or enter device model/serial details.',
      });
      return;
    }

    setVerifying(true);
    try {
      const resp = await verifyDocumentProof({
        foundItemId: foundItem.id,
        lostItemId: lostItem?.id || null,
        documentPhotoUrl: docPhotoUrl || null,
        deviceDetails,
        matchScore,
        userEmail,
        claimantName: userProfile?.fullName,
        claimantPhone: userProfile?.phone,
        claimantRole: userProfile?.role,
      });

      if (resp.verified) {
        handleSuccessResponse(resp);
      } else {
        setResult(resp);
        addToast({
          type: 'error',
          title: `Document Check ${resp.confidence}% (< 80%)`,
          message: 'Ensure the bill/warranty brand matches or use Spot Verification.',
        });
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Document Check Error', message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleSpotVerification = async () => {
    setVerifying(true);
    try {
      const resp = await verifyOwnership({
        foundItemId: foundItem.id,
        lostItemId: lostItem?.id || null,
        mode: 'spot_verification',
        matchScore: 90,
        userEmail,
        claimantName: userProfile?.fullName,
        claimantPhone: userProfile?.phone,
        claimantRole: userProfile?.role,
      });
      if (resp.verified) {
        handleSuccessResponse(resp);
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Spot Pass Error', message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!result) return;
    downloadRecoveryReceipt({
      receiptId: result.receipt_id,
      recoveryCode: result.recovery_code,
      mode: result.mode,
      tier: result.tier,
      passStatus: result.pass_status,
      itemTitle: foundItem.title,
      category: foundItem.category,
      pickupLocation: result.pickup_location,
      finderContact: result.finder_contact,
      confidence: result.confidence,
      spotInstructions: result.spot_instructions,
    });
    addToast({
      type: 'success',
      title: 'Receipt Downloaded',
      message: `Saved Cluon-Receipt-${result.receipt_id}.html`,
    });
  };

  const tabs = [
    { id: 'qa', label: 'Quick Q&A (80%)', icon: Bot },
    { id: 'photo', label: 'Photo / Selfie', icon: Camera },
    { id: 'document', label: 'Other / Bill Proof', icon: FileText },
    { id: 'spot', label: 'Spot Verify', icon: KeyRound },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#03050c]/85 backdrop-blur-lg overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 18 }}
          className="relative w-full max-w-2xl glass-card rounded-t-3xl sm:rounded-3xl bg-[#070d1e]/95 border border-[#00F0FF]/35 overflow-hidden my-auto max-h-[95vh] sm:max-h-[92vh] flex flex-col"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/15 border border-[#00F0FF]/40 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#00F0FF]" />
              </div>
              <div>
                <h2 className="text-base md:text-lg font-bold text-white">
                  Tiered Ownership Verification — Agent-03
                </h2>
                <p className="text-[11px] font-mono text-slate-400">
                  {highValue
                    ? 'TIER B: COSTLY ASSET (BILL PROOF + MANDATORY SPOT CHECK)'
                    : 'TIER A: EVERYDAY ITEM (80% SIMPLE CLUE / PHOTO APPROVAL)'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white"
              aria-label="Close interrogation modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {/* Tier Protection Banner */}
            {highValue ? (
              <div className="px-3.5 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <ShieldWarn className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>High-Value Asset Protection Active</span>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/35 shrink-0">
                  Mandatory Final Spot Check
                </span>
              </div>
            ) : (
              <div className="px-3.5 py-2 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#10B981]">
                  Tier A — Everyday Item Fast-Track (&ge; 80% Clue / Selfie)
                </span>
                <span className="text-[10px] font-mono uppercase text-emerald-300">
                  Instant Pickup Pass
                </span>
              </div>
            )}

            {/* Target Item Summary */}
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center gap-3.5">
              <img
                src={foundItem.image_url || getCategoryFallbackImage(foundItem.category)}
                onError={(e) => {
                  e.currentTarget.src = getCategoryFallbackImage(foundItem.category);
                }}
                alt={foundItem.title}
                className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0 bg-[#050811]"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                  {foundItem.category}
                </span>
                <h3 className="text-sm font-bold text-white mt-1 truncate">
                  {foundItem.title}
                </h3>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#10B981]" />
                  Custody Zone: {foundItem.location}
                </p>
              </div>
            </div>

            {/* Verified Receipt & Spot Pass View */}
            {result?.verified ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-4"
              >
                <motion.div
                  initial={{ scale: 1.25, rotate: -4, opacity: 0 }}
                  animate={{ scale: 1, rotate: -1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className={`mx-auto w-fit px-4 py-2.5 rounded-xl border-2 font-mono font-extrabold tracking-wide text-xs md:text-sm text-center flex items-center gap-2 ${
                    result.requires_spot_check
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200 shadow-[0_0_28px_rgba(245,158,11,0.3)]'
                      : 'border-[#10B981] bg-[#10B981]/15 text-[#10B981] shadow-[0_0_28px_rgba(16,185,129,0.35)]'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span>
                    {result.pass_status ||
                      `IDENTITY VERIFIED (${result.confidence}%)`}
                  </span>
                </motion.div>

                {/* Receipt & Spot Pass Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#10B981]/12 via-[#071126] to-[#00F0FF]/10 border border-[#10B981]/45 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-[#10B981]" />
                      <span className="text-xs font-mono font-bold text-[#10B981] uppercase">
                        Recovery Receipt &amp; Spot Pass
                      </span>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/35">
                      RECEIPT: {result.receipt_id || 'RCP-000000'}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <QrCodeSvg value={result.recovery_code} size={120} />
                      <span className="text-xs font-mono font-extrabold text-[#10B981]">
                        {result.recovery_code}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2.5 text-xs w-full">
                      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                        <p className="text-[10px] font-mono uppercase text-slate-400">
                          Designated Campus Spot Location
                        </p>
                        <p className="font-semibold text-white mt-0.5 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#00F0FF] shrink-0 mt-0.5" />
                          <span>{result.pickup_location}</span>
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/[0.04] border border-[#10B981]/35 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-mono uppercase text-slate-400">
                              Finder / Custodian Contact
                            </p>
                            <p className="font-bold text-white mt-0.5">
                              {result.finder_name || 'Campus Custodian'}{' '}
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] ml-1">
                                {result.finder_role || 'Custodian'}
                              </span>
                            </p>
                            <p className="text-xs font-mono text-emerald-200 mt-0.5">
                              {result.finder_phone || extractPhoneNumber(result.finder_contact)}
                            </p>
                          </div>

                          <a
                            href={`tel:${extractPhoneNumber(
                              result.finder_phone || result.finder_contact
                            )}`}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] font-bold text-xs flex items-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.45)] hover:opacity-95 transition-opacity shrink-0"
                          >
                            <Phone className="w-4 h-4" />
                            Call Finder Now
                          </a>
                        </div>
                      </div>

                      <div
                        className={`p-2.5 rounded-xl border leading-relaxed ${
                          result.requires_spot_check
                            ? 'bg-amber-500/12 border-amber-400/40 text-amber-100'
                            : 'bg-[#00F0FF]/10 border-[#00F0FF]/30 text-cyan-100'
                        }`}
                      >
                        <span
                          className={`block text-[10px] font-mono uppercase mb-0.5 ${
                            result.requires_spot_check ? 'text-amber-300' : 'text-[#00F0FF]'
                          }`}
                        >
                          {result.requires_spot_check
                            ? 'Mandatory Handover Rule'
                            : 'Pickup Instructions'}
                        </span>
                        {result.spot_instructions}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadReceipt}
                    className="py-2.5 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50 flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#00F0FF]" />
                    Download Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2.5 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50 flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#10B981]" />
                    Print Pass
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] font-bold text-xs flex items-center justify-center"
                  >
                    Done · View in Passes
                  </button>
                </div>
              </motion.div>
            ) : (
              <>
                {/* 4 Verification Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = method === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setMethod(tab.id);
                          setResult(null);
                        }}
                        className={`py-2 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          active
                            ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/45 shadow-[0_0_14px_rgba(0,240,255,0.16)]'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Denial Alert */}
                {result && !result.verified && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/45 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-rose-300 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" />
                        SCORE {result.confidence}% (NEED &ge; 80%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setResult(null)}
                        className="text-[11px] font-mono text-rose-200 hover:underline flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    </div>
                    <p className="text-xs text-rose-100/90">{result.feedback}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setResult(null);
                          setMethod('document');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#00F0FF]/15 border border-[#00F0FF]/40 text-[11px] font-semibold text-[#00F0FF]"
                      >
                        Upload Bill / Doc Proof
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResult(null);
                          setMethod('spot');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 text-[11px] font-semibold text-[#10B981]"
                      >
                        Use Spot Verification
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* PATH 1: Quick Q&A */}
                {method === 'qa' && (
                  <form onSubmit={handleQaSubmit} className="space-y-4">
                    <div className="px-3 py-2 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/25 text-[11px] text-cyan-200 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#00F0FF] shrink-0" />
                      <span>
                        {highValue
                          ? 'Answer with partial device clues (>=80% passes digital check, followed by 30s Live Spot Check).'
                          : 'Everyday Item: basic color, brand, or 1–2 simple clues (>=80%) immediately unlocks your pass!'}
                      </span>
                    </div>

                    {qList.map((question, idx) => (
                      <div key={idx} className="space-y-2">
                        <div className="flex items-start gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-[#00F0FF]/15 border border-[#00F0FF]/40 flex items-center justify-center shrink-0 mt-0.5">
                            <Bot className="w-4 h-4 text-[#00F0FF]" />
                          </div>
                          <div className="p-3 rounded-2xl rounded-tl-sm bg-white/[0.04] border border-white/10 text-xs text-slate-100 leading-relaxed flex-1">
                            <span className="block text-[10px] font-mono text-[#00F0FF] mb-1">
                              AGENT-03 // CHALLENGE 0{idx + 1}
                            </span>
                            {question}
                          </div>
                        </div>

                        <div className="pl-9">
                          <input
                            type="text"
                            value={answers[idx]}
                            onChange={(e) => {
                              const next = [...answers];
                              next[idx] = e.target.value;
                              setAnswers(next);
                            }}
                            placeholder="Enter basic color, brand, or simple clue..."
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811]/90 border border-[#00F0FF]/30 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => setMethod('spot')}
                      className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 hover:bg-amber-500/15 text-left flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <KeyRound className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="text-xs font-medium text-amber-200">
                          Don&apos;t have details or receipt? Use <strong>Spot Verification</strong>
                        </span>
                      </div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-400/20 text-amber-200">
                        Unlock on Spot
                      </span>
                    </button>

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={verifying}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] text-xs font-bold flex items-center gap-2 shadow-[0_0_24px_rgba(0,240,255,0.28)] disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {verifying ? 'Evaluating (80% Threshold)...' : 'Verify Ownership'}
                      </button>
                    </div>
                  </form>
                )}

                {/* PATH 2: Photo / Selfie Proof */}
                {method === 'photo' && (
                  <form onSubmit={handlePhotoSubmit} className="space-y-4">
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/25 text-xs text-cyan-100">
                      Upload a prior photo of the item or a selfie with it. Gemini Vision checks visual alignment (&ge; 80% approves digital proof).
                    </div>

                    <input
                      ref={photoFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f, setProofPhotoUrl, 'Selfie / Photo Proof');
                      }}
                    />

                    <div
                      onClick={() => photoFileRef.current?.click()}
                      className="p-5 rounded-2xl border-2 border-dashed border-[#00F0FF]/35 bg-white/[0.02] hover:border-[#00F0FF] cursor-pointer text-center space-y-2 transition-colors"
                    >
                      {proofPhotoUrl ? (
                        <div className="space-y-2">
                          <img
                            src={proofPhotoUrl}
                            alt="Proof preview"
                            className="h-44 mx-auto rounded-xl object-contain border border-white/15"
                          />
                          <p className="text-xs font-mono text-[#10B981]">
                            Photo uploaded · Click to replace
                          </p>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-7 h-7 text-[#00F0FF] mx-auto" />
                          <p className="text-sm font-semibold text-white">
                            {uploading
                              ? 'Uploading to cluon-images...'
                              : 'Upload Selfie / Prior Photo Proof'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Stored in Supabase bucket <code className="text-[#00F0FF]">cluon-images</code>
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                      <span>Testing without a camera photo?</span>
                      <button
                        type="button"
                        onClick={() => setProofPhotoUrl(foundItem.image_url)}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/15 text-[#00F0FF] hover:border-[#00F0FF]/50"
                      >
                        Use Reference Photo Proof
                      </button>
                    </div>

                    <input
                      type="text"
                      value={userNote}
                      onChange={(e) => setUserNote(e.target.value)}
                      placeholder="Optional context (e.g. Selfie taken with my device in hostel)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                    />

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={verifying || uploading}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {verifying ? 'Comparing Photos...' : 'Verify with Photo Proof'}
                      </button>
                    </div>
                  </form>
                )}

                {/* PATH 3: Other / Document & Bill Proof (Tier B High-Value & General) */}
                {method === 'document' && (
                  <form onSubmit={handleDocumentSubmit} className="space-y-4">
                    <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-100">
                      Upload a photo of your <strong>Purchase Bill / Invoice, Warranty Card, Box Serial/IMEI sticker, or Device Ownership Screen</strong>, or enter specific device/model details.
                    </div>

                    <input
                      ref={docFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f, setDocPhotoUrl, 'Document / Bill Proof');
                      }}
                    />

                    <div
                      onClick={() => docFileRef.current?.click()}
                      className="p-5 rounded-2xl border-2 border-dashed border-amber-400/40 bg-white/[0.02] hover:border-amber-300 cursor-pointer text-center space-y-2 transition-colors"
                    >
                      {docPhotoUrl ? (
                        <div className="space-y-2">
                          <img
                            src={docPhotoUrl}
                            alt="Document proof preview"
                            className="h-40 mx-auto rounded-xl object-contain border border-white/15"
                          />
                          <p className="text-xs font-mono text-[#10B981]">
                            Document image uploaded · Click to replace
                          </p>
                        </div>
                      ) : (
                        <>
                          <FileText className="w-7 h-7 text-amber-300 mx-auto" />
                          <p className="text-sm font-semibold text-white">
                            {uploading
                              ? 'Uploading Document...'
                              : 'Upload Bill / Invoice / Warranty / Box Serial Photo'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Verified against found asset brand &amp; model via Gemini Vision
                          </p>
                        </>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-1.5">
                        Device / Purchase Details (Serial, IMEI, Order ID, or Brand/Model)
                      </label>
                      <textarea
                        rows={2}
                        value={deviceDetails}
                        onChange={(e) => setDeviceDetails(e.target.value)}
                        placeholder={`e.g. Apple ${foundItem.title}, bought Aug 2025, Serial last 4: 9X4K, or AppleCare invoice`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={verifying || uploading}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-[#00F0FF] text-[#050811] text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {verifying ? 'Verifying Document Proof...' : 'Verify Document / Bill Proof'}
                      </button>
                    </div>
                  </form>
                )}

                {/* PATH 4: Spot Verification */}
                {method === 'spot' && (
                  <div className="space-y-4">
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/12 via-[#091224] to-[#10B981]/12 border border-amber-400/40 space-y-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                          <KeyRound className="w-4 h-4 text-amber-300" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">
                            No Details / No Receipt — Unlock on Spot
                          </h3>
                          <p className="text-[11px] font-mono text-amber-300">
                            LIVE CAMPUS HANDOVER VERIFICATION
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-200 leading-relaxed">
                        {highValue
                          ? 'Because this is a high-value item (Laptop/Mobile/Watch), final handover requires a 30-second Live Spot Verification in front of the Finder/Identifier (unlock device password/PIN, match live IMEI/serial, or show original ID/bill on spot).'
                          : 'No prior details or receipt required. Visit the designated Spot Location on campus and demonstrate live ownership in front of the Identifier / Finder to collect your item.'}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <span className="block text-[10px] font-mono uppercase text-slate-400">
                            Designated Spot Location
                          </span>
                          <span className="font-semibold text-white">
                            BESTIU Campus — {foundItem.location} Helpdesk / Block-A Security Desk
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                          <span className="block text-[10px] font-mono uppercase text-slate-400">
                            Mandatory Handover Rule
                          </span>
                          <span className="font-semibold text-emerald-300">
                            30s Live Unlock / Serial / ID Check on Spot
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={handleSpotVerification}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-[#10B981] text-[#050811] text-xs font-bold flex items-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.28)] disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {verifying
                          ? 'Generating Spot Pass...'
                          : 'Generate Spot Verification Pass & Receipt'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
