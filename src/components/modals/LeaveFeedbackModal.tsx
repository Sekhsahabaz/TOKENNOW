import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, MessageSquare, ThumbsUp, Building2, Stethoscope, Clock, ShieldCheck, CheckCircle2, HeartHandshake } from 'lucide-react';
import { StarRating } from '../common/StarRating';
import { api } from '../../utils/api';
import { useApp } from '../../context/AppContext';
import type { Token, Doctor, Chamber } from '../../types/index';

interface LeaveFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  token?: Token & { doctor?: Doctor; chamber?: Chamber };
  doctor?: Doctor;
  chamber?: Chamber;
  onSuccess?: () => void;
}

const COMMON_TAGS = [
  'Punctual Doctor',
  'Accurate Diagnosis',
  'Clear Explanations',
  'Clean AC Lounge',
  'Helpful Reception',
  'Digital Token Saved Time',
  'Kind & Empathetic',
  'Thorough Checkup',
  'Minimal Wait Time',
  'Child Friendly',
  'Affordable Fee',
  'Modern Facilities',
];

export const LeaveFeedbackModal: React.FC<LeaveFeedbackModalProps> = ({
  isOpen,
  onClose,
  token,
  doctor: propDoctor,
  chamber: propChamber,
  onSuccess,
}) => {
  const { currentUser, showToast, refreshData, doctors, chambers } = useApp();

  // Resolve doctor and chamber
  const resolvedDoctor =
    propDoctor ||
    token?.doctor ||
    doctors.find((d) => d.id === token?.doctorId);

  const resolvedChamber =
    propChamber ||
    token?.chamber ||
    chambers.find((c) => c.id === token?.chamberId || c.id === resolvedDoctor?.chamberId);

  const [doctorRating, setDoctorRating] = useState<number>(5);
  const [chamberRating, setChamberRating] = useState<number>(5);
  const [waitTimeRating, setWaitTimeRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Clear Explanations', 'Helpful Reception']);
  const [comment, setComment] = useState<string>('');
  const [doctorFeedbackPrivate, setDoctorFeedbackPrivate] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedDoctor || !resolvedChamber) {
      showToast('Error', 'Missing doctor or chamber details for feedback', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const patientUserId = currentUser?.id || token?.patientUserId || 'guest_patient';
      const patientName = token?.patientName || currentUser?.name || 'Verified Patient';

      await api.submitReview({
        tokenId: token?.id,
        patientUserId,
        patientName,
        chamberId: resolvedChamber.id,
        chamberName: resolvedChamber.name,
        doctorId: resolvedDoctor.id,
        doctorName: resolvedDoctor.name,
        doctorRating,
        chamberRating,
        waitTimeRating,
        comment: comment.trim(),
        tags: selectedTags,
        doctorFeedbackPrivate: doctorFeedbackPrivate.trim() || undefined,
        isAnonymous,
      });

      setSubmittedSuccess(true);
      showToast('Thank You!', 'Your review has been published and helps improve Purulia healthcare services.', 'success');
      await refreshData();
      onSuccess?.();

      setTimeout(() => {
        setSubmittedSuccess(false);
        onClose();
      }, 1800);
    } catch (err: any) {
      console.error('Error submitting review:', err);
      showToast('Failed to submit review', err.message || 'Please try again', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[92vh]"
          id="leave-feedback-modal-card"
        >
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-700 text-white flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md text-white flex items-center justify-center font-bold text-xl shrink-0 border border-white/30">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/30">
                    Post-Consultation Feedback
                  </span>
                  {token?.tokenNumber && (
                    <span className="text-[10px] font-extrabold text-amber-200 bg-amber-900/40 px-2 py-0.5 rounded-full border border-amber-400/40">
                      Token #{token.tokenNumber}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-black mt-1 truncate">
                  Rate Your Experience
                </h3>
                <p className="text-xs text-blue-100 truncate mt-0.5">
                  {resolvedDoctor ? `Dr. ${resolvedDoctor.name.replace(/^Dr\.?\s*/i, '')}` : 'Doctor'}{' '}
                  • {resolvedChamber?.name || 'Clinic Chamber'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
              id="btn-close-feedback-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {submittedSuccess ? (
            <div className="p-10 flex flex-col items-center justify-center text-center space-y-4 my-auto">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center border-4 border-emerald-50 shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-2xl font-black text-slate-900">Review Submitted!</h4>
              <p className="text-sm text-slate-600 max-w-sm">
                Thank you for helping other patients in Purulia find quality healthcare and helping clinics improve their service standards.
              </p>
            </div>
          ) : (
            /* Form Body */
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
              {/* Doctor and Chamber Summary Pill */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-slate-900">
                      Dr. {resolvedDoctor?.name.replace(/^Dr\.?\s*/i, '')}
                    </h5>
                    <p className="text-xs text-slate-500">{resolvedDoctor?.specialty}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium truncate max-w-[180px]">{resolvedChamber?.name}</span>
                </div>
              </div>

              {/* 3 Rating Categories */}
              <div className="space-y-4 bg-slate-50/60 p-4 rounded-2xl border border-slate-100">
                {/* Doctor Rating */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4 text-blue-600" />
                      <label className="text-sm font-bold text-slate-900">
                        Doctor Consultation & Care
                      </label>
                    </div>
                    <p className="text-xs text-slate-500">
                      Bedside manner, patient listening, and diagnosis explanation
                    </p>
                  </div>
                  <StarRating
                    value={doctorRating}
                    onChange={setDoctorRating}
                    showLabel
                    size="lg"
                    idPrefix="feedback-doctor"
                  />
                </div>

                {/* Chamber Environment Rating */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-teal-600" />
                      <label className="text-sm font-bold text-slate-900">
                        Chamber Cleanliness & Facilities
                      </label>
                    </div>
                    <p className="text-xs text-slate-500">
                      Lounge cleanliness, seating, washroom, and staff courtesy
                    </p>
                  </div>
                  <StarRating
                    value={chamberRating}
                    onChange={setChamberRating}
                    showLabel
                    size="lg"
                    idPrefix="feedback-chamber"
                  />
                </div>

                {/* Waiting Experience Rating */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <label className="text-sm font-bold text-slate-900">
                        Token Queue & Wait Time
                      </label>
                    </div>
                    <p className="text-xs text-slate-500">
                      Punctuality of token calls and live tracking accuracy
                    </p>
                  </div>
                  <StarRating
                    value={waitTimeRating}
                    onChange={setWaitTimeRating}
                    showLabel
                    size="lg"
                    idPrefix="feedback-waittime"
                  />
                </div>
              </div>

              {/* Quick Tags Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  What went well? (Select Highlights)
                </label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_TAGS.map((tag) => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-500/20'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                        id={`btn-tag-${tag.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Written Patient Comment */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span>Your Review & Comments</span>
                  <span className="text-[11px] font-normal text-slate-400">Public review</span>
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details about the consultation, prescription clarity, and clinic experience to help fellow Purulia patients..."
                  className="w-full text-sm p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white placeholder:text-slate-400"
                  id="textarea-feedback-comment"
                />
              </div>

              {/* Private Constructive Feedback (Optional) */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-700" />
                  <span>Private Suggestions for Doctor / Reception (Optional)</span>
                </div>
                <p className="text-[11px] text-amber-800/80">
                  This note will only be seen by the clinic manager to improve service quality (not visible on public reviews).
                </p>
                <input
                  type="text"
                  value={doctorFeedbackPrivate}
                  onChange={(e) => setDoctorFeedbackPrivate(e.target.value)}
                  placeholder="e.g., Please turn on AC earlier, or add more chairs in the lobby..."
                  className="w-full text-xs p-2.5 rounded-xl border border-amber-300/80 focus:outline-none focus:ring-2 focus:ring-amber-500/30 bg-white placeholder:text-slate-400"
                  id="input-private-feedback"
                />
              </div>

              {/* Anonymous Checkbox */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {isAnonymous ? 'Posting Anonymously' : `Posting as ${token?.patientName || currentUser?.name || 'Verified Patient'}`}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isAnonymous ? 'Your name will be hidden from the public list' : 'Includes "Verified Patient" badge'}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="sr-only peer"
                    id="checkbox-feedback-anonymous"
                  />
                  <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  id="btn-cancel-feedback"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  id="btn-submit-feedback"
                >
                  {isSubmitting ? (
                    'Publishing...'
                  ) : (
                    <>
                      <ThumbsUp className="w-4 h-4" />
                      Publish Review
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
