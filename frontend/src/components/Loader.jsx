export default function Loader({ fullScreen = true }) {
  const spinner = <span className="h-8 w-8 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />;
  if (!fullScreen) {
    return <div className="flex justify-center py-16">{spinner}</div>;
  }
  return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
}
