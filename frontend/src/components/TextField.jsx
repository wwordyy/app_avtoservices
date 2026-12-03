export default function TextField({ label, error, hint, id, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      {/* text-base на мобильных, чтобы iOS не увеличивал страницу при фокусе */}
      <input
        id={id}
        className={`h-11 rounded-lg border bg-white px-3 text-base text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 sm:text-sm dark:bg-slate-900 dark:text-white ${
          error ? 'border-red-500' : 'border-slate-300 dark:border-slate-700'
        }`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : (
        hint && <p className="text-sm text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  );
}
