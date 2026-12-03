import { Link } from 'react-router-dom';

const cardClass =
  'rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900';

export default function SectionGrid({ sections }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sections.map((section) => {
        const inner = (
          <>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">{section.title}</h3>
              {!section.to && (
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  скоро
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{section.description}</p>
          </>
        );

        if (section.to) {
          return (
            <Link
              key={section.title}
              to={section.to}
              className={`${cardClass} transition hover:border-brand-500`}
            >
              {inner}
            </Link>
          );
        }

        return (
          <div key={section.title} className={cardClass}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
