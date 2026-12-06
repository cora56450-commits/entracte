import React, { useEffect } from 'react';
import { KButton, KProportionalFrame } from './ui/RococoPrimitives';

export interface ConfirmModalProps {
  title: string;
  body: string;
  cancelLabel: string; // Pink left button ("不做")
  confirmLabel: string; // Cream right button ("执行")
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Unified confirmation modal matching Board 018_Confirm & Spec Appendix 2 #5:
 * - Left pink button is ALWAYS the safe "do nothing" choice
 * - Both Enter and Esc map to the left pink cancel button!
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  body,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(18, 10, 12, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-animate"
        style={{ width: 'min(520px, 92vw)' }}
      >
        <KProportionalFrame
          kind="letter2"
          style={{ width: '100%' }}
          paddingOverride="12% 11% 12% 11%"
          contentClassName="flex flex-col items-center justify-center text-center"
        >
          <div style={{ fontSize: 19, fontWeight: 700, color: '#4A3226', marginBottom: 8 }}>
            {title}
          </div>
          <div style={{ fontSize: 14.5, color: '#6E5446', lineHeight: 1.65, marginBottom: 20 }}>
            {body}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
            <KButton
              type="button"
              variant="short-pink"
              minWidthPx={120}
              heightPx={36}
              onClick={onCancel}
              autoFocus
            >
              {cancelLabel}
            </KButton>
            <KButton
              type="button"
              variant="short-cream"
              minWidthPx={120}
              heightPx={36}
              onClick={onConfirm}
            >
              {confirmLabel}
            </KButton>
          </div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
