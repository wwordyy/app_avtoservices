export default function ConsentField({ id, checked, onChange, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
        <input
          id={id}
          name={id}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="mt-1 h-4 w-4 shrink-0 accent-brand-500"
        />
        <span>{children}</span>
      </label>
      {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
