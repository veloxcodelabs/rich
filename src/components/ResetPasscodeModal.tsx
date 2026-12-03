import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { updatePasscode } from '../lib/auth';
import { validateNewPasscode } from '../lib/validation';

interface ResetPasscodeModalProps {
  isOpen: boolean;
  notice?: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

export const ResetPasscodeModal: React.FC<ResetPasscodeModalProps> = ({
  isOpen,
  notice,
  onClose,
  onUpdated,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ passcode?: string; confirm?: string }>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateNewPasscode(passcode, confirm);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    const message = await updatePasscode(passcode);
    setLoading(false);
    if (message) {
      setFormError(message);
      return;
    }
    setPasscode('');
    setConfirm('');
    onUpdated();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-xl border border-[#222222] bg-[#0d0d0d] shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#151515] text-[#888888] hover:text-white border border-[#333333]"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="space-y-1 text-center pb-5 border-b border-[#222222]">
          <h2 className="font-serif text-xl font-bold text-white uppercase tracking-wider">Choose a new passcode</h2>
          <p className="text-xs text-[#888888]">
            Your reset link is confirmed. Set a new confidential passcode for this membership.
          </p>
        </div>
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {notice && (
            <p role="alert" className="rounded-sm border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {notice}
            </p>
          )}
          <div>
            <label htmlFor="new-passcode" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1.5">
              New passcode
            </label>
            <div className="relative">
              <input
                id="new-passcode"
                type="password"
                autoComplete="new-password"
                value={passcode}
                aria-invalid={Boolean(errors.passcode)}
                aria-describedby={errors.passcode ? 'new-passcode-error' : undefined}
                onChange={(event) => {
                  setPasscode(event.target.value);
                  setErrors((current) => ({ ...current, passcode: undefined }));
                }}
                className={`w-full rounded-sm border bg-[#151515] pl-9 pr-3.5 py-2.5 text-xs text-[#e0e0e0] focus:outline-none ${
                  errors.passcode ? 'border-rose-500/80' : 'border-[#333333] focus:border-[#d4af37]'
                }`}
              />
              <KeyRound className="h-4 w-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            {errors.passcode && (
              <p id="new-passcode-error" role="alert" className="mt-1 text-[11px] text-rose-300">{errors.passcode}</p>
            )}
          </div>
          <div>
            <label htmlFor="confirm-passcode" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1.5">
              Confirm passcode
            </label>
            <input
              id="confirm-passcode"
              type="password"
              autoComplete="new-password"
              value={confirm}
              aria-invalid={Boolean(errors.confirm)}
              aria-describedby={errors.confirm ? 'confirm-passcode-error' : undefined}
              onChange={(event) => {
                setConfirm(event.target.value);
                setErrors((current) => ({ ...current, confirm: undefined }));
              }}
              className={`w-full rounded-sm border bg-[#151515] px-3.5 py-2.5 text-xs text-[#e0e0e0] focus:outline-none ${
                errors.confirm ? 'border-rose-500/80' : 'border-[#333333] focus:border-[#d4af37]'
              }`}
            />
            {errors.confirm && (
              <p id="confirm-passcode-error" role="alert" className="mt-1 text-[11px] text-rose-300">{errors.confirm}</p>
            )}
          </div>
          {formError && (
            <p role="alert" className="text-xs text-rose-300">{formError}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-sm bg-gradient-to-tr from-[#c5a059] to-[#8e6e3d] py-3 text-xs uppercase tracking-widest font-bold text-white hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Saving passcode...' : 'Save new passcode'}
          </button>
        </form>
      </div>
    </div>
  );
};
