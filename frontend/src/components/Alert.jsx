const tones = {
  error:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  warning:
    'border-brand-500 bg-yellow-50 text-slate-800 dark:border-brand-600 dark:bg-yellow-950/40 dark:text-yellow-200',
};

export default function Alert({ children, tone = 'error' }) {
  if (!children) return null;
  return (
    <div role="alert" className={`rounded-lg border px-4 py-3 text-sm ${tones[tone] ?? tones.error}`}>
      {children}
    </div>
  );
}
