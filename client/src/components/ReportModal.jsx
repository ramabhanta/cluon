import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  Sparkles,
  MapPin,
  Tag,
  Shield,
  Radio,
  Cpu,
  CheckCircle2,
  ArrowRight,
  Image as ImageIcon,
  Plus,
  Mail,
  UserCheck,
  Download,
} from 'lucide-react';
import {
  REPORT_CATEGORIES,
  REPORT_ZONES,
  playLaserBeep,
  getCategoryFallbackImage,
} from '../lib/constants';
import {
  uploadImageToStorage,
  analyzeItemImage,
  createItemRecord,
  matchLostItem,
  matchLostForFound,
  connectOwnerHandover,
} from '../lib/api';
import { downloadRecoveryReceipt } from '../lib/receipt';

const SAMPLE_PRESETS = [
  {
    label: 'MacBook Pro 14"',
    url: 'http://localhost:5000/demo-images/macbook-pro.svg',
  },
  {
    label: 'AirPods Case',
    url: 'http://localhost:5000/demo-images/airpods-pro.svg',
  },
  {
    label: 'Hydro Flask',
    url: 'http://localhost:5000/demo-images/hydro-flask.svg',
  },
];

export default function ReportModal({
  isOpen,
  initialType = 'found',
  onClose,
  userEmail,
  userProfile,
  laserFxEnabled = true,
  onItemCreated,
  onClaimMatchedItem,
  onRefreshData,
  addToast,
}) {
  const [reportType, setReportType] = useState(initialType);
  const [imageUrl, setImageUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [location, setLocation] = useState('Central Library');
  const [description, setDescription] = useState('');
  const [aiTags, setAiTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [secretClues, setSecretClues] = useState([]);

  const [useProfileContact, setUseProfileContact] = useState(true);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactRole, setContactRole] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
  const [lostMatches, setLostMatches] = useState(null); // matches when user reports LOST
  const [foundOwnerMatches, setFoundOwnerMatches] = useState(null); // lost owners when user reports FOUND
  const [createdItem, setCreatedItem] = useState(null);
  const [connectingLostId, setConnectingLostId] = useState(null);
  const [handoverReceipt, setHandoverReceipt] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setReportType(initialType || 'found');
      setImageUrl('');
      setScanning(false);
      setTitle('');
      setCategory('Electronics');
      setLocation('Central Library');
      setDescription('');
      setAiTags([]);
      setTagInput('');
      setSecretClues([]);
      setUseProfileContact(true);
      setContactName(userProfile?.fullName || 'Vinay Kumar');
      setContactPhone(userProfile?.phone || '+91 9876543210');
      setContactEmail(userProfile?.email || userEmail || 'demo.judge@bestiu.edu.in');
      setContactRole(userProfile?.role || 'Student');
      setPipelineStep(0);
      setLostMatches(null);
      setFoundOwnerMatches(null);
      setCreatedItem(null);
      setConnectingLostId(null);
      setHandoverReceipt(null);
    }
  }, [isOpen, initialType]);

  const runVisionScan = async (url, activeType) => {
    setScanning(true);
    playLaserBeep(laserFxEnabled);
    try {
      const result = await analyzeItemImage(url, activeType);
      setTitle(result.title || '');
      setCategory(result.category || 'Electronics');
      setDescription(result.description || '');
      setAiTags(Array.isArray(result.ai_tags) ? result.ai_tags : []);
      setSecretClues(Array.isArray(result.secret_clues) ? result.secret_clues : []);
      addToast({
        type: 'ai',
        title: 'Agent-01 Vision Complete',
        message: `Extracted ${result.ai_tags?.length || 0} tags and ${
          result.secret_clues?.length || 0
        } concealed clues.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Vision Scan Error',
        message: err.message || 'Could not analyze image; fill fields manually.',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleFileSelected = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      addToast({
        type: 'error',
        title: 'Invalid File',
        message: 'Please select an image file (PNG, JPG, WebP).',
      });
      return;
    }

    setScanning(true);
    try {
      const { url } = await uploadImageToStorage(file);
      setImageUrl(url);
      await runVisionScan(url, reportType);
    } catch (err) {
      setScanning(false);
      addToast({ type: 'error', title: 'Upload Failed', message: err.message });
    }
  };

  const handleSamplePreset = async (url) => {
    setImageUrl(url);
    await runVisionScan(url, reportType);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (!clean || aiTags.includes(clean)) return;
    setAiTags([...aiTags, clean]);
    setTagInput('');
  };

  const handleConnectOwner = async (match) => {
    if (!createdItem || !match?.lost_item) return;
    setConnectingLostId(match.lost_item_id);
    try {
      const res = await connectOwnerHandover({
        foundItemId: createdItem.id,
        lostItemId: match.lost_item_id,
        matchScore: match.match_score,
        userEmail,
      });
      setHandoverReceipt(res);
      addToast({
        type: 'success',
        title: 'Owner Handover Dispatched!',
        message: `Connected with ${res.owner_email} · Receipt ${res.receipt_id}`,
      });
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      addToast({ type: 'error', title: 'Handover Error', message: err.message });
    } finally {
      setConnectingLostId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      addToast({
        type: 'error',
        title: 'Title Required',
        message: 'Provide an item title or scan an image first.',
      });
      return;
    }

    setSubmitting(true);
    setPipelineStep(1);
    try {
      const formattedContact = `${contactName.trim() || 'Campus Member'} (${
        contactRole.trim() || 'Student'
      }) · ${contactPhone.trim() || '+91 9876543210'}`;

      const payload = {
        type: reportType,
        title: title.trim(),
        category,
        location,
        description: description.trim() || `${reportType} item reported at ${location}.`,
        image_url: imageUrl || getCategoryFallbackImage(category),
        ai_tags: aiTags,
        secret_clues:
          reportType === 'found'
            ? secretClues.length > 0
              ? secretClues
              : ['Unique wear pattern or personal marking verified by custodian']
            : [],
        finder_contact: formattedContact,
        finder_name: reportType === 'found' ? contactName.trim() : '',
        finder_phone: reportType === 'found' ? contactPhone.trim() : '',
        finder_role: reportType === 'found' ? contactRole.trim() : '',
        reporter_name: reportType === 'lost' ? contactName.trim() : '',
        reporter_phone: reportType === 'lost' ? contactPhone.trim() : '',
        reporter_role: reportType === 'lost' ? contactRole.trim() : '',
        status: 'active',
        user_email: contactEmail.trim() || userEmail || 'demo.judge@bestiu.edu.in',
      };

      const { item } = await createItemRecord(payload);
      setCreatedItem(item);
      onItemCreated(item);
      setPipelineStep(2);

      if (reportType === 'lost') {
        // Flow A: Report Lost -> instant cross-check against Found Vault
        const { matches } = await matchLostItem(item);
        const list = matches || [];
        setPipelineStep(3);
        setLostMatches(list);
        addToast({
          type: list.length > 0 ? 'ai' : 'info',
          title: list.length > 0 ? 'Instant Match Found in Vault!' : 'Added to Lost Signals',
          message:
            list.length > 0
              ? `${list.length} matching Found Vault item(s) ready to claim now.`
              : 'Your lost report is now live in Lost Signals.',
        });
      } else {
        // Flow B: Report Found -> instant cross-check against Lost Signals
        const { matches } = await matchLostForFound(item);
        const list = matches || [];
        setPipelineStep(3);
        setFoundOwnerMatches(list);
        addToast({
          type: list.length > 0 ? 'ai' : 'success',
          title: list.length > 0 ? 'Active Lost Owner Found!' : 'Stored in Found Vault',
          message:
            list.length > 0
              ? `${list.length} matching Lost Signal(s) detected for instant handover.`
              : `"${item.title}" secured safely in Found Vault.`,
        });
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Submission Error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const showingResults = lostMatches !== null || foundOwnerMatches !== null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#03050c]/80 backdrop-blur-lg overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 20 }}
          className="relative w-full max-w-3xl glass-card rounded-t-3xl sm:rounded-3xl bg-[#080e1f]/95 border border-[#00F0FF]/30 overflow-hidden my-auto max-h-[95vh] sm:max-h-[92vh] flex flex-col"
        >
          {/* Modal Header */}
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#00F0FF]/15 border border-[#00F0FF]/40 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#00F0FF]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  Drop &amp; Scan — Instant Neural Cross-Check
                </h2>
                <p className="text-[11px] font-mono text-slate-400">
                  BIDIRECTIONAL VAULT &amp; SIGNAL MATCHING ENGINE
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-5">
            {/* Spring-Animated Found / Lost Toggle */}
            <div className="relative grid grid-cols-2 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
              {['found', 'lost'].map((t) => {
                const active = reportType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={showingResults}
                    onClick={() => {
                      setReportType(t);
                      setLostMatches(null);
                      setFoundOwnerMatches(null);
                      setPipelineStep(0);
                    }}
                    className={`relative z-10 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                      active ? 'text-[#050811]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="reportTypePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-xl ${
                          t === 'found'
                            ? 'bg-gradient-to-r from-[#00F0FF] to-[#10B981]'
                            : 'bg-gradient-to-r from-amber-400 to-orange-400'
                        }`}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      {t === 'found' ? (
                        <>
                          <Shield className="w-4 h-4" />
                          Report Found Item
                        </>
                      ) : (
                        <>
                          <Radio className="w-4 h-4" />
                          Report Lost Item
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* FLOW A RESULT PANEL: Report Lost -> Cross-Check Found Vault */}
            {lostMatches !== null ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Lost Report Saved', sub: 'Status: Active' },
                    { label: 'Agent-02 Vault Scan', sub: 'Cross-Checked' },
                    {
                      label: lostMatches.length > 0 ? 'Match Ready' : 'Queued in Signals',
                      sub: `${lostMatches.length} Candidate(s)`,
                    },
                  ].map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 text-center"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] mx-auto mb-1" />
                      <p className="text-xs font-bold text-white">{s.label}</p>
                      <p className="text-[10px] font-mono text-[#10B981]">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {lostMatches.length > 0 ? (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/45 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#00F0FF]">
                          Instant Match Found in Vault!
                        </p>
                        <p className="text-xs text-slate-300">
                          Matching item(s) are already in custody. Assign &amp; verify ownership right now.
                        </p>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#00F0FF]/20 text-[#00F0FF]">
                        {lostMatches.length} FOUND
                      </span>
                    </div>

                    {lostMatches.map((m) => (
                      <div
                        key={m.found_item_id}
                        className="p-4 rounded-2xl bg-white/[0.04] border border-[#00F0FF]/45 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                      >
                        <img
                          src={m.found_item?.image_url}
                          alt={m.found_item?.title}
                          className="w-20 h-20 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-white truncate">
                              {m.found_item?.title}
                            </h4>
                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40">
                              {m.match_score}% MATCH
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{m.reason}</p>
                          <p className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#10B981]" />
                            {m.found_item?.location}
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#00F0FF] to-[#10B981]"
                              style={{ width: `${m.match_score}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onClaimMatchedItem({
                              foundItem: m.found_item,
                              lostItem: createdItem,
                              questions: m.questions,
                              matchScore: m.match_score,
                            });
                          }}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(0,240,255,0.3)] shrink-0"
                        >
                          Assign / Claim This Item Now
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-center space-y-2">
                    <Radio className="w-7 h-7 text-amber-300 mx-auto" />
                    <p className="text-sm font-bold text-white">
                      No matching found item yet — added to Lost Signals list
                    </p>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      As soon as someone reports it found, Cluon&apos;s neural matcher will correlate it and alert you immediately.
                    </p>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            ) : foundOwnerMatches !== null ? (
              /* FLOW B RESULT PANEL: Report Found -> Cross-Check Lost Signals */
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Found Vault Saved', sub: 'Clues Encrypted' },
                    { label: 'Lost Signals Scan', sub: 'Cross-Checked' },
                    {
                      label:
                        foundOwnerMatches.length > 0 ? 'Owner Located!' : 'Safe in Vault',
                      sub: `${foundOwnerMatches.length} Signal(s)`,
                    },
                  ].map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 text-center"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] mx-auto mb-1" />
                      <p className="text-xs font-bold text-white">{s.label}</p>
                      <p className="text-[10px] font-mono text-[#10B981]">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {handoverReceipt ? (
                  <div className="p-5 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/45 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#10B981] uppercase flex items-center gap-2">
                        <UserCheck className="w-4 h-4" />
                        Owner Handover Connected!
                      </span>
                      <span className="text-xs font-mono text-[#00F0FF]">
                        {handoverReceipt.receipt_id} · {handoverReceipt.recovery_code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200">
                      Connected with owner <strong>{handoverReceipt.owner_email}</strong>. Spot handover pass generated for <strong>{handoverReceipt.pickup_location}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        downloadRecoveryReceipt({
                          receiptId: handoverReceipt.receipt_id,
                          recoveryCode: handoverReceipt.recovery_code,
                          mode: 'spot_verification',
                          itemTitle: createdItem?.title,
                          category: createdItem?.category,
                          pickupLocation: handoverReceipt.pickup_location,
                          finderContact: handoverReceipt.finder_contact,
                          confidence: handoverReceipt.confidence,
                          spotInstructions: handoverReceipt.spot_instructions,
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-[#00F0FF]/20 border border-[#00F0FF]/45 text-[#00F0FF] text-xs font-semibold inline-flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Handover Receipt
                    </button>
                  </div>
                ) : foundOwnerMatches.length > 0 ? (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/45 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#10B981]">
                          Active Lost Owner Found!
                        </p>
                        <p className="text-xs text-slate-300">
                          A student already reported a matching lost item. Connect immediately for fast handover.
                        </p>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#10B981]/20 text-[#10B981]">
                        {foundOwnerMatches.length} MATCH
                      </span>
                    </div>

                    {foundOwnerMatches.map((m) => (
                      <div
                        key={m.lost_item_id}
                        className="p-4 rounded-2xl bg-white/[0.04] border border-[#10B981]/40 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                      >
                        <img
                          src={m.lost_item?.image_url}
                          alt={m.lost_item?.title}
                          className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-white truncate">
                              {m.lost_item?.title}
                            </h4>
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                              {m.match_score}% MATCH
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{m.reason}</p>
                          <p className="text-[11px] font-mono text-cyan-200 flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-[#00F0FF]" />
                            Owner: {m.lost_item?.user_email || 'campus.student@bestiu.edu.in'}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={connectingLostId === m.lost_item_id}
                          onClick={() => handleConnectOwner(m)}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#00F0FF] text-[#050811] text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          {connectingLostId === m.lost_item_id
                            ? 'Connecting...'
                            : 'Connect with Owner / Handover'}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/35 text-center space-y-2">
                    <Shield className="w-7 h-7 text-[#00F0FF] mx-auto" />
                    <p className="text-sm font-bold text-white">
                      Stored safely in Found Vault (status: active)
                    </p>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      No active lost report matched yet. Your found item and concealed clues are indexed in Found Vault, ready whenever the owner searches or reports it lost.
                    </p>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white hover:border-[#00F0FF]/50"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            ) : (
              /* INPUT FORM FOR BOTH FLOWS */
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Drag & Drop + Laser Scan Preview */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                  className={`relative rounded-2xl border-2 border-dashed transition-all overflow-hidden ${
                    dragOver
                      ? 'border-[#00F0FF] bg-[#00F0FF]/10'
                      : 'border-white/15 bg-white/[0.02] hover:border-[#00F0FF]/45'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                  />

                  {imageUrl ? (
                    <div className="relative h-52 w-full bg-[#04070f] flex items-center justify-center overflow-hidden">
                      <img
                        src={imageUrl}
                        alt="Uploaded preview"
                        className="w-full h-full object-contain"
                      />

                      <div className="absolute inset-3 pointer-events-none">
                        <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#00F0FF]" />
                        <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#00F0FF]" />
                        <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#00F0FF]" />
                        <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#00F0FF]" />
                      </div>

                      {scanning && (
                        <>
                          <motion.div
                            className="absolute inset-x-0 h-1 bg-[#00F0FF] shadow-[0_0_24px_6px_rgba(0,240,255,0.85)] z-20"
                            initial={{ top: '0%' }}
                            animate={{ top: ['0%', '96%', '0%'] }}
                            transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                          />
                          <div className="absolute inset-0 bg-[#00F0FF]/10 backdrop-blur-[1px] flex items-center justify-center z-10">
                            <div className="px-4 py-2 rounded-xl bg-[#050811]/90 border border-[#00F0FF]/60 flex items-center gap-2.5">
                              <Cpu className="w-4 h-4 text-[#00F0FF] animate-spin" />
                              <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF]">
                                NEURAL VISION SCANNING...
                              </span>
                            </div>
                          </div>
                        </>
                      )}

                      {!scanning && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-[#050811]/85 border border-white/20 text-xs text-white hover:border-[#00F0FF]/60"
                        >
                          Replace Photo
                        </button>
                      )}
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="p-7 text-center cursor-pointer space-y-2"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-[#00F0FF]/15 border border-[#00F0FF]/35 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5 text-[#00F0FF]" />
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {reportType === 'lost'
                          ? 'Upload a photo or old picture of your lost item (Recommended)'
                          : 'Drop item photo here or click to upload'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {reportType === 'lost'
                          ? 'Photo previews enable instant Visual Search & peak Neural Match accuracy'
                          : 'Uploads to Supabase cluon-images & auto-scans with Gemini Vision'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Quick Sample Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Quick Demo Scan:
                  </span>
                  {SAMPLE_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleSamplePreset(p.url)}
                      className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-cyan-200 hover:border-[#00F0FF]/50 transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1.5">
                      Item Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Space Gray MacBook Pro 14&quot;"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-1.5">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#0a1122] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00F0FF]/60"
                      >
                        {REPORT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-1.5">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        Campus Zone
                      </label>
                      <select
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#0a1122] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00F0FF]/60"
                      >
                        {REPORT_ZONES.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5">
                    Visual Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Auto-generated by Agent-01 Vision or describe distinguishing features..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5">
                    <Tag className="w-3 h-3 inline mr-1" />
                    Editable AI Tags
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {aiTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-xs font-mono px-2.5 py-1 rounded-lg bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => setAiTags(aiTags.filter((t) => t !== tag))}
                          className="hover:text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Add tag (press Enter)"
                      className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-slate-200 hover:border-[#00F0FF]/40 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                </div>

                {/* Auto-Fill Contact Details + Manual Override */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#00F0FF] uppercase">
                        {reportType === 'found'
                          ? 'Finder Contact Details (Encrypted Until Verified)'
                          : 'Owner / Reporter Contact Details'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Pre-filled from your authenticated profile, or edit manually for someone else.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setUseProfileContact(true);
                          setContactName(userProfile?.fullName || 'Vinay Kumar');
                          setContactPhone(userProfile?.phone || '+91 9876543210');
                          setContactEmail(userProfile?.email || userEmail || '');
                          setContactRole(userProfile?.role || 'Student');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                          useProfileContact
                            ? 'bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Use My Profile Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setUseProfileContact(false)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                          !useProfileContact
                            ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Edit / Enter Manually
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={contactName}
                        disabled={useProfileContact}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#050811]/70 border border-white/10 text-xs text-white disabled:opacity-75 focus:outline-none focus:border-[#00F0FF]/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={contactPhone}
                        disabled={useProfileContact}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#050811]/70 border border-white/10 text-xs text-white disabled:opacity-75 focus:outline-none focus:border-[#00F0FF]/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={contactEmail}
                        disabled={useProfileContact}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#050811]/70 border border-white/10 text-xs text-white disabled:opacity-75 focus:outline-none focus:border-[#00F0FF]/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 mb-1">
                        Campus Role
                      </label>
                      <input
                        type="text"
                        value={contactRole}
                        disabled={useProfileContact}
                        onChange={(e) => setContactRole(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#050811]/70 border border-white/10 text-xs text-white disabled:opacity-75 focus:outline-none focus:border-[#00F0FF]/60"
                      />
                    </div>
                  </div>
                </div>

                {reportType === 'found' && (
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1.5">
                      Extracted Secret Clues ({secretClues.length})
                    </label>
                    <div className="p-2.5 rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 text-[11px] text-emerald-200 min-h-[42px]">
                      {secretClues.length > 0
                        ? secretClues.join(' · ')
                        : 'Upload or scan an image to extract concealed ownership clues.'}
                    </div>
                  </div>
                )}

                {submitting && (
                  <div className="p-4 rounded-2xl bg-[#00F0FF]/10 border border-[#00F0FF]/40 flex items-center gap-2 text-xs font-mono text-[#00F0FF]">
                    <Cpu className="w-4 h-4 animate-spin" />
                    <span>
                      {reportType === 'lost'
                        ? `STEP ${Math.max(1, pipelineStep)}/3: SAVING LOST SIGNAL & SCANNING FOUND VAULT...`
                        : `STEP ${Math.max(1, pipelineStep)}/3: SECURING FOUND ITEM & CHECKING LOST SIGNALS...`}
                    </span>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || scanning}
                    className={`min-h-[44px] px-5 py-2.5 rounded-xl text-[#050811] text-xs font-bold shadow-[0_0_24px_rgba(0,240,255,0.3)] hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2 ${
                      reportType === 'lost'
                        ? 'bg-gradient-to-r from-amber-400 to-[#00F0FF]'
                        : 'bg-gradient-to-r from-[#00F0FF] to-[#10B981]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    {submitting
                      ? reportType === 'lost'
                        ? 'Scanning Vault...'
                        : 'Checking Lost Signals...'
                      : reportType === 'lost'
                      ? 'Submit Lost Report & Scan Vault'
                      : 'Submit Found Report & Check Lost Signals'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
