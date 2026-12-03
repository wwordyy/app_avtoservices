import { useCallback, useEffect, useState } from 'react';
import Button from './Button.jsx';
import TextAreaField from './TextAreaField.jsx';

export function ConfirmDialog({
  open,
  message,
  confirmLabel = 'Да',
  cancelLabel = 'Отмена',
  reasonLabel,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setReasonError('');
    }
  }, [open]);

  if (!open) return null;

  function submit() {
    if (reasonLabel) {
      const value = reason.trim();
      if (value.length < 2) {
        setReasonError('Укажите причину');
        return;
      }
      onConfirm(value);
      return;
    }
    onConfirm(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-slate-900 dark:text-white">{message}</p>
        {reasonLabel ? (
          <div className="mt-4">
            <TextAreaField
              id="confirm-reason"
              label={reasonLabel}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              error={reasonError}
            />
          </div>
        ) : null}
        <div className="mt-6 flex gap-2">
          {cancelLabel ? (
            <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
              {cancelLabel}
            </Button>
          ) : null}
          <Button type="button" className="flex-1" onClick={submit}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function useConfirm() {
  const [state, setState] = useState(null);

  const confirm = useCallback((message, options = {}) => {
    return new Promise((resolve) => {
      setState({
        message,
        confirmLabel: options.confirmLabel ?? 'Да',
        cancelLabel: options.cancelLabel === undefined ? 'Отмена' : options.cancelLabel,
        reasonLabel: options.reasonLabel,
        resolve,
      });
    });
  }, []);

  function close(result) {
    setState((current) => {
      current?.resolve(result);
      return null;
    });
  }

  const dialog = (
    <ConfirmDialog
      open={Boolean(state)}
      message={state?.message}
      confirmLabel={state?.confirmLabel}
      cancelLabel={state?.cancelLabel}
      reasonLabel={state?.reasonLabel}
      onConfirm={(value) => close(value)}
      onCancel={() => close(false)}
    />
  );

  return { confirm, dialog };
}
