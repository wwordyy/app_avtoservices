export default function CarPhoto({ photoUrl, makeModel, canEdit = false, uploading = false, onFile }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900">
        {photoUrl ? (
          <img src={photoUrl} alt={makeModel || 'Автомобиль'} className="max-h-80 w-full object-contain" />
        ) : (
          <div className="flex h-44 items-center justify-center text-sm text-slate-400">Нет фото</div>
        )}
      </div>
      {canEdit && (
        <label className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto">
          {uploading ? 'Загрузка…' : photoUrl ? 'Заменить фото' : 'Загрузить фото'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onFile?.(file);
            }}
          />
        </label>
      )}
    </div>
  );
}

export function CarThumb({ photoUrl, className = '' }) {
  if (!photoUrl) return null;
  return <img src={photoUrl} alt="" className={`h-14 w-20 shrink-0 rounded-lg object-cover ${className}`} />;
}
