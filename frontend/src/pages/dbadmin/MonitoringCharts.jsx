function ChartCard({ title, hint, children, className = '' }) {
  return (
    <article
      className={`rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</h3>
      {hint ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </article>
  );
}

function Donut({ ratio, label, trackClass, barClass }) {
  const clamped = Math.min(1, Math.max(0, ratio || 0));
  const r = 56;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto h-40 w-40">
      <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90" aria-hidden="true">
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="16" className={trackClass} />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          strokeWidth="16"
          strokeLinecap="round"
          className={barClass}
          strokeDasharray={`${clamped * c} ${c}`}
        />
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-slate-900 dark:text-white">
        {label}
      </p>
    </div>
  );
}

function SegmentDonut({ slices, label }) {
  const r = 56;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  let offset = 0;
  return (
    <div className="relative mx-auto h-40 w-40">
      <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90" aria-hidden="true">
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="16" className="stroke-slate-200 dark:stroke-slate-800" />
        {slices.map((slice) => {
          const length = total ? (slice.value / total) * c : 0;
          const circle = (
            <circle
              key={slice.id}
              cx="80"
              cy="80"
              r={r}
              fill="none"
              strokeWidth="16"
              strokeDasharray={`${length} ${c}`}
              strokeDashoffset={-offset}
              className={slice.stroke}
            />
          );
          offset += length;
          return circle;
        })}
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-slate-900 dark:text-white">
        {label}
      </p>
    </div>
  );
}

function VerticalBars({ items, formatValue }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div className="flex h-40 items-end gap-2">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <p className="text-[11px] text-slate-500">{item.value ? formatValue(item.value) : ''}</p>
          <div className="flex h-28 w-full items-end">
            <div
              className="w-full rounded-t-md bg-brand-500"
              style={{ height: `${Math.max(item.value ? 6 : 2, (item.value / max) * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

function LineChart({ series }) {
  const width = 320;
  const height = 140;
  const pad = 8;
  const values = series.flatMap((item) => item.values);
  const max = Math.max(1, ...values);
  const count = Math.max(...series.map((item) => item.values.length), 1);

  function points(list) {
    if (list.length === 0) return '';
    return list
      .map((value, index) => {
        const x = pad + (count <= 1 ? 0 : (index / (count - 1)) * (width - pad * 2));
        const y = pad + (1 - value / max) * (height - pad * 2);
        return `${x},${y}`;
      })
      .join(' ');
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full" role="img" aria-label="График нагрузки диска">
      <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} className="stroke-slate-200 dark:stroke-slate-800" />
      {series.map((item) =>
        item.values.length ? (
          <polyline
            key={item.id}
            fill="none"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            className={item.className}
            points={points(item.values)}
          />
        ) : null,
      )}
    </svg>
  );
}

const STATUS_STYLE = {
  записан: { bar: 'bg-slate-400', stroke: 'stroke-slate-400' },
  принят: { bar: 'bg-sky-400', stroke: 'stroke-sky-400' },
  диагностика: { bar: 'bg-violet-400', stroke: 'stroke-violet-400' },
  согласование: { bar: 'bg-orange-400', stroke: 'stroke-orange-400' },
  'в работе': { bar: 'bg-brand-500', stroke: 'stroke-brand-500' },
  готов: { bar: 'bg-emerald-400', stroke: 'stroke-emerald-400' },
  закрыт: { bar: 'bg-slate-600', stroke: 'stroke-slate-500' },
  отменён: { bar: 'bg-red-400', stroke: 'stroke-red-400' },
};

function formatMoney(value) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(value);
}

const TABLE_LABELS = {
  work_orders: 'заказ-наряды',
  work_order_items: 'позиции нарядов',
  work_order_approvals: 'согласования',
  clients: 'клиенты',
  cars: 'автомобили',
  users: 'сотрудники',
  audit_log: 'аудит',
  backup_log: 'резервные копии',
  payments: 'платежи',
  parts: 'запчасти',
  services: 'услуги',
  service_bays: 'посты',
  purchase_orders: 'закупки',
  mechanics: 'механики',
  suppliers: 'поставщики',
  roles: 'роли',
  service_categories: 'категории услуг',
};

export default function MonitoringCharts({ disk, activity, history, tables, system, formatBytes }) {
  const diskTotal = disk?.totalBytes;
  const diskFree = disk?.freeBytes;
  const diskUsed =
    diskTotal != null && diskFree != null ? Math.max(0, diskTotal - diskFree) : null;
  const diskRatio = diskTotal > 0 && diskUsed != null ? diskUsed / diskTotal : null;
  const connectionMax = activity?.maxConnections || 0;
  const connectionRatio = connectionMax > 0 ? activity.connections / connectionMax : 0;
  const barMax = Math.max(1, ...tables.map((item) => item.sizeBytes));

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <ChartCard
        title="Диск"
        hint={diskRatio == null ? 'Размер диска недоступен' : `занято ${formatBytes(diskUsed)} из ${formatBytes(diskTotal)}`}
      >
        {diskRatio == null ? (
          <p className="text-sm text-slate-500">Нет данных для диаграммы</p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Donut
              ratio={diskRatio}
              label={`${Math.round(diskRatio * 100)}%`}
              trackClass="stroke-slate-200 dark:stroke-slate-800"
              barClass={diskRatio >= 0.8 ? 'stroke-red-500' : 'stroke-brand-500'}
            />
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                занято {formatBytes(diskUsed)}
              </li>
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                свободно {formatBytes(diskFree)}
              </li>
            </ul>
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Подключения"
        hint={connectionMax ? `занято ${activity.connections} из ${connectionMax}` : 'лимит неизвестен'}
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Donut
            ratio={connectionRatio}
            label={`${activity.connections}`}
            trackClass="stroke-slate-200 dark:stroke-slate-800"
            barClass={connectionRatio >= 0.8 ? 'stroke-red-500' : 'stroke-sky-400'}
          />
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
              активные сессии {activity.connections}
            </li>
            <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              свободно {Math.max(0, connectionMax - activity.connections)}
            </li>
            <li className="text-slate-500 dark:text-slate-400">запросов сейчас: {activity.activeQueries}</li>
          </ul>
        </div>
      </ChartCard>

      <ChartCard
        title="Чтение и запись"
        hint="скорость за последние минуты, опрос каждые 5 секунд"
        className="lg:col-span-2"
      >
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Собираем точки графика…</p>
        ) : (
          <>
            <LineChart
              series={[
                {
                  id: 'read',
                  className: 'stroke-brand-500',
                  values: (history.length === 1 ? [history[0], history[0]] : history).map((point) => point.read),
                },
                {
                  id: 'write',
                  className: 'stroke-sky-400',
                  values: (history.length === 1 ? [history[0], history[0]] : history).map((point) => point.write),
                },
              ]}
            />
            <ul className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                чтение
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                запись
              </li>
            </ul>
          </>
        )}
      </ChartCard>

      <ChartCard title="Самые крупные таблицы" hint="размер с индексами" className="lg:col-span-2">
        {tables.length === 0 ? (
          <p className="text-sm text-slate-500">Таблиц пока нет</p>
        ) : (
          <div className="space-y-3">
            {tables.map((item) => (
              <div key={item.name}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-slate-700 dark:text-slate-200">{TABLE_LABELS[item.name] || item.name}</span>
                  <span className="shrink-0 text-slate-500">{formatBytes(item.sizeBytes)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${Math.max(4, (item.sizeBytes / barMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </ChartCard>

      {system ? (
        <>
          <div className="lg:col-span-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">По системе</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Наряды, оплаты, склад и посты — живые данные сервиса
            </p>
          </div>

          <ChartCard
            title="Активность пользователей"
            hint={`активен, если входил за ${system.users?.days ?? 7} дн. и не заблокирован`}
            className="lg:col-span-2"
          >
            {system.users ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {[
                  { id: 'staff', title: 'Сотрудники', stats: system.users.staff },
                  { id: 'clients', title: 'Клиенты', stats: system.users.clients },
                ].map((group) => (
                  <div key={group.id} className="flex flex-col items-center gap-4 sm:flex-row">
                    <SegmentDonut
                      label={String(group.stats.total)}
                      slices={[
                        { id: 'active', value: group.stats.active, stroke: 'stroke-emerald-400' },
                        { id: 'inactive', value: group.stats.inactive, stroke: 'stroke-slate-400' },
                      ]}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{group.title}</p>
                      <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                        <li className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                          активные {group.stats.active}
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                          неактивные {group.stats.inactive}
                        </li>
                        <li className="text-slate-500 dark:text-slate-400">
                          из них заблокированы {group.stats.banned}
                        </li>
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Нет данных</p>
            )}
          </ChartCard>

          <ChartCard title="Объём данных" hint="сколько сущностей сейчас в базе">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{system.counts.clients}</p>
                <p className="mt-1 text-xs text-slate-500">клиенты</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{system.counts.cars}</p>
                <p className="mt-1 text-xs text-slate-500">автомобили</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{system.counts.orders}</p>
                <p className="mt-1 text-xs text-slate-500">наряды</p>
              </div>
            </div>
          </ChartCard>

          <ChartCard
            title="Наряды по статусам"
            hint={`всего ${system.counts.orders}`}
          >
            {system.counts.orders === 0 ? (
              <p className="text-sm text-slate-500">Нарядов пока нет</p>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <SegmentDonut
                  label={system.counts.orders}
                  slices={system.ordersByStatus
                    .filter((item) => item.count > 0)
                    .map((item) => ({
                      id: item.status,
                      value: item.count,
                      stroke: STATUS_STYLE[item.status]?.stroke || 'stroke-slate-400',
                    }))}
                />
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {system.ordersByStatus
                    .filter((item) => item.count > 0)
                    .map((item) => (
                      <li key={item.status} className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLE[item.status]?.bar || 'bg-slate-400'}`} />
                        {item.status} · {item.count}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Оплаты за 7 дней"
            hint={`сумма ${formatMoney(system.paymentsTotal)}`}
            className="lg:col-span-2"
          >
            <VerticalBars
              items={system.paymentsWeek.map((day) => ({ label: day.label, value: day.amount }))}
              formatValue={formatMoney}
            />
          </ChartCard>

          <ChartCard
            title="Склад"
            hint={
              system.warehouse.total
                ? `ниже минимума: ${system.warehouse.low} из ${system.warehouse.total}`
                : 'номенклатуры нет'
            }
          >
            {system.warehouse.total === 0 ? (
              <p className="text-sm text-slate-500">Запчастей пока нет</p>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <SegmentDonut
                  label={String(system.warehouse.total)}
                  slices={[
                    { id: 'ok', value: system.warehouse.ok, stroke: 'stroke-emerald-400' },
                    { id: 'low', value: system.warehouse.low, stroke: 'stroke-red-400' },
                  ]}
                />
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    в норме {system.warehouse.ok}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    дефицит {system.warehouse.low}
                  </li>
                </ul>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Посты"
            hint={`занято ${system.bays.busy}, свободно ${system.bays.free}`}
          >
            {system.bays.busy + system.bays.free === 0 ? (
              <p className="text-sm text-slate-500">Постов пока нет</p>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <Donut
                  ratio={(system.bays.busy + system.bays.free)
                    ? system.bays.busy / (system.bays.busy + system.bays.free)
                    : 0}
                  label={`${system.bays.busy}`}
                  trackClass="stroke-slate-200 dark:stroke-slate-800"
                  barClass="stroke-orange-400"
                />
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                    заняты {system.bays.busy}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    свободны {system.bays.free}
                  </li>
                </ul>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Резервные копии"
            hint="сколько успешных и с ошибкой за всё время"
            className="lg:col-span-2"
          >
            {system.backups.success + system.backups.error === 0 ? (
              <p className="text-sm text-slate-500">Копий пока нет</p>
            ) : (
              <div className="space-y-3">
                {[
                  { id: 'success', label: 'успешно', value: system.backups.success, bar: 'bg-emerald-400' },
                  { id: 'error', label: 'ошибка', value: system.backups.error, bar: 'bg-red-400' },
                ].map((item) => {
                  const max = Math.max(1, system.backups.success, system.backups.error);
                  return (
                    <div key={item.id}>
                      <div className="mb-1 flex justify-between text-sm text-slate-600 dark:text-slate-300">
                        <span>{item.label}</span>
                        <span>{item.value}</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${item.bar}`}
                          style={{ width: `${Math.max(item.value ? 6 : 0, (item.value / max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ChartCard>
        </>
      ) : null}
    </div>
  );
}
