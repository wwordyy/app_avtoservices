export default function EncryptedText({ value, revealed = false }) {
  if (value == null || value === '') return '—';
  if (revealed) return value;
  return (
    <span className="break-all font-mono text-xs text-slate-500 dark:text-slate-400" title="Данные зашифрованы">
      {value}
    </span>
  );
}
