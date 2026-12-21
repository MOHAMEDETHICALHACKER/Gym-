import { useState } from 'react';
import { Dumbbell } from 'lucide-react';

export const BRAND_IMAGES = {
  logo: '/src/assets/images/vishy_logo_1797830419239.jpg',
  heroGym: '/src/assets/images/hero_gym_1797830419001.jpg',
  facilityStrength: '/src/assets/images/facility_strength_1797830419243.jpg',
  facilityCardio: '/src/assets/images/facility_cardio_1797830419937.jpg',
  trainerStrength: '/src/assets/images/trainer_strength_1797830420118.jpg',
  trainerConditioning: '/src/assets/images/trainer_conditioning_1797830421032.jpg',
};

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#181818] via-[#111111] to-[#050505] text-[#A3A3A3] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Dumbbell className="h-8 w-8 text-[#FFD400]/70 mb-2" />
        {fallbackLabel && <span className="text-xs font-medium tracking-wide px-3 text-center">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

interface GoogleSignInButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export function GoogleSignInButton({
  onClick,
  disabled = false,
  label = 'Sign in with Google',
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button whitespace-nowrap shrink-0"
    >
      <div className="gsi-material-button-icon">
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" className="block w-full h-full">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
      </div>
      <span>{disabled ? 'Signing in...' : label}</span>
    </button>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#262626] bg-[#111111] p-6">
        <h3 id="confirm-dialog-title" className="font-display text-2xl font-bold text-white">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#262626] px-4 py-2 text-sm font-medium text-white hover:bg-[#181818] transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#FFD400] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#E6BF00] transition-colors whitespace-nowrap shrink-0"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
