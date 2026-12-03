

export default function Logo({ inverted = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-lg font-bold text-black">
        A
      </span>
      <span className={`text-xl font-bold ${inverted ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
        Avto<span className="text-brand-600">Pro</span>
      </span>
    </div>
  );
}
