export default function Footer({ shortcuts = false }) {
  return (
    <footer className="border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <p>© {new Date().getFullYear()} AvtoPro · информационная система автосервиса</p>
      {shortcuts ? (
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          Alt+G главная · Alt+T тема · Alt+Q выход · Alt+B назад
        </p>
      ) : null}
    </footer>
  );
}
