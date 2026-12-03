import { Link } from 'react-router-dom';
import Footer from '../components/Footer.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-6xl font-bold text-brand-600">404</p>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Страница не найдена</h1>
        <Link to="/" className="font-medium text-brand-600 hover:text-brand-700">
          На главную
        </Link>
      </div>
      <Footer />
    </div>
  );
}
