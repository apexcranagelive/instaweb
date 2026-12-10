import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import {
  ISSUE_TYPES,
  REGIONS,
  type SubmissionPayload,
  type UnbanRequest,
} from '../types/unban.ts';
import { validateSubmission, type ValidationErrors } from '../utils/validation.ts';

interface UidSubmissionCardProps {
  onSubmitted: (created: UnbanRequest) => void;
  onTrackExisting: (requestId: string) => void;
}

export function UidSubmissionCard({
  onSubmitted,
  onTrackExisting,
}: UidSubmissionCardProps) {
  const [uid, setUid] = useState('');
  const [nickname, setNickname] = useState('');
  const [region, setRegion] = useState('');
  const [issueType, setIssueType] = useState('');
  const [details, setDetails] = useState('');

  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [duplicateInfo, setDuplicateInfo] = useState<{
    requestId: string;
    status: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    setDuplicateInfo(null);

    const payload: SubmissionPayload = {
      uid,
      nickname,
      region,
      issueType,
      details,
    };

    const validation = validateSubmission(payload);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.sanitized),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 409 && data.existingRequestId) {
        setDuplicateInfo({
          requestId: data.existingRequestId,
          status: data.existingStatus || 'Pending',
        });
        setServerError(data.error || 'An active request for this UID already exists.');
        return;
      }

      if (!response.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setServerError(data.error || 'Could not submit your request. Please try again.');
        return;
      }

      if (data.request) {
        setUid('');
        setNickname('');
        setRegion('');
        setIssueType('');
        setDetails('');
        onSubmitted(data.request as UnbanRequest);
      }
    } catch {
      setServerError('Network error while contacting the portal server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.section
      id="submit-request-card"
      aria-labelledby="submission-form-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="glass-surface glass-gold-edge relative overflow-hidden rounded-xl p-6 sm:p-7"
    >
      {/* Subtle top gold-crimson hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-red-600 via-amber-400 to-red-600 opacity-85"
      />

      <div className="mb-5">
        <h2
          id="submission-form-heading"
          className="font-display text-2xl font-bold tracking-wide text-white uppercase sm:text-[26px]"
        >
          UID Unban Submission
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Enter your Free Fire numeric UID and issue details to generate a trackable portal request ID.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-500/40 bg-red-950/45 p-4 text-sm text-red-200"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-medium text-red-100">{serverError}</p>
              {duplicateInfo && (
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <span className="font-mono-tabular text-xs text-amber-300">
                    Existing ID: {duplicateInfo.requestId} ({duplicateInfo.status})
                  </span>
                  <button
                    type="button"
                    onClick={() => onTrackExisting(duplicateInfo.requestId)}
                    className="inline-flex items-center gap-1.5 rounded border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    <span>Track Existing Request</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Free Fire UID */}
        <div>
          <label htmlFor="ff-uid" className="mb-1.5 block text-sm font-medium text-zinc-200">
            Free Fire UID <span className="text-red-400">*</span>
          </label>
          <input
            id="ff-uid"
            name="uid"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 2849103745"
            value={uid}
            onChange={(e) => {
              setUid(e.target.value);
              if (fieldErrors.uid) {
                setFieldErrors((prev) => ({ ...prev, uid: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.uid)}
            aria-describedby={fieldErrors.uid ? 'ff-uid-error' : 'ff-uid-hint'}
            className={`font-mono-tabular w-full rounded-lg border bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors focus:outline-none ${
              fieldErrors.uid
                ? 'border-red-500 focus:border-red-400'
                : 'border-white/12 focus:border-amber-400/70'
            }`}
          />
          {fieldErrors.uid ? (
            <p id="ff-uid-error" className="mt-1.5 text-xs font-medium text-red-400">
              {fieldErrors.uid}
            </p>
          ) : (
            <p id="ff-uid-hint" className="mt-1 text-xs text-zinc-500">
              Numeric digits only (6 to 15 digits from your in-game profile).
            </p>
          )}
        </div>

        {/* Player Nickname (optional) */}
        <div>
          <label htmlFor="ff-nickname" className="mb-1.5 block text-sm font-medium text-zinc-200">
            Player Nickname <span className="text-xs font-normal text-zinc-500">(Optional)</span>
          </label>
          <input
            id="ff-nickname"
            name="nickname"
            type="text"
            maxLength={32}
            placeholder="e.g. CrimsonWolf"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              if (fieldErrors.nickname) {
                setFieldErrors((prev) => ({ ...prev, nickname: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.nickname)}
            className="w-full rounded-lg border border-white/12 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-amber-400/70 focus:outline-none"
          />
          {fieldErrors.nickname && (
            <p className="mt-1.5 text-xs font-medium text-red-400">{fieldErrors.nickname}</p>
          )}
        </div>

        {/* Region + Account Issue */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ff-region" className="mb-1.5 block text-sm font-medium text-zinc-200">
              Region <span className="text-red-400">*</span>
            </label>
            <select
              id="ff-region"
              name="region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                if (fieldErrors.region) {
                  setFieldErrors((prev) => ({ ...prev, region: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.region)}
              className={`w-full rounded-lg border bg-[#090a0e] px-3.5 py-2.5 text-sm text-white transition-colors focus:outline-none ${
                fieldErrors.region
                  ? 'border-red-500 focus:border-red-400'
                  : 'border-white/12 focus:border-amber-400/70'
              }`}
            >
              <option value="">Select server region</option>
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
            {fieldErrors.region && (
              <p className="mt-1.5 text-xs font-medium text-red-400">{fieldErrors.region}</p>
            )}
          </div>

          <div>
            <label htmlFor="ff-issue" className="mb-1.5 block text-sm font-medium text-zinc-200">
              Account Issue <span className="text-red-400">*</span>
            </label>
            <select
              id="ff-issue"
              name="issueType"
              value={issueType}
              onChange={(e) => {
                setIssueType(e.target.value);
                if (fieldErrors.issueType) {
                  setFieldErrors((prev) => ({ ...prev, issueType: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.issueType)}
              className={`w-full rounded-lg border bg-[#090a0e] px-3.5 py-2.5 text-sm text-white transition-colors focus:outline-none ${
                fieldErrors.issueType
                  ? 'border-red-500 focus:border-red-400'
                  : 'border-white/12 focus:border-amber-400/70'
              }`}
            >
              <option value="">Select issue category</option>
              {ISSUE_TYPES.map((issue) => (
                <option key={issue} value={issue}>
                  {issue}
                </option>
              ))}
            </select>
            {fieldErrors.issueType && (
              <p className="mt-1.5 text-xs font-medium text-red-400">{fieldErrors.issueType}</p>
            )}
          </div>
        </div>

        {/* Optional Appeal Context */}
        <div>
          <label htmlFor="ff-details" className="mb-1.5 block text-sm font-medium text-zinc-200">
            Appeal Context <span className="text-xs font-normal text-zinc-500">(Optional)</span>
          </label>
          <textarea
            id="ff-details"
            name="details"
            rows={2}
            maxLength={500}
            placeholder="Briefly explain what happened before the restriction..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full resize-none rounded-lg border border-white/12 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-amber-400/70 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="cta-glow flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-5 py-3 text-sm font-bold tracking-wide text-white transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{submitting ? 'Submitting Request...' : 'Submit Request'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-zinc-500">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500/75" aria-hidden="true" />
          <p>
            Submissions are recorded in this portal for administrator review tracking. This site is
            independent and does not directly modify Garena account statuses.
          </p>
        </div>
      </form>
    </motion.section>
  );
}
