export const DUMP_TABLES = [
  { key: 'roles', model: 'role' },
  { key: 'app_settings', model: 'appSetting', idField: 'key' },
  { key: 'users', model: 'user', dateField: 'createdAt' },
  { key: 'mechanics', model: 'mechanic' },
  { key: 'clients', model: 'client', dateField: 'createdAt' },
  { key: 'service_categories', model: 'serviceCategory' },
  { key: 'services', model: 'service' },
  { key: 'service_bays', model: 'serviceBay' },
  { key: 'parts', model: 'part' },
  { key: 'suppliers', model: 'supplier' },
  { key: 'cars', model: 'car' },
  { key: 'work_orders', model: 'workOrder', dateField: 'createdAt' },
  { key: 'work_order_items', model: 'workOrderItem' },
  { key: 'payments', model: 'payment', dateField: 'paidAt' },
  { key: 'work_order_approvals', model: 'workOrderApproval', dateField: 'sentAt' },
  { key: 'purchase_orders', model: 'purchaseOrder', dateField: 'orderedAt' },
  { key: 'audit_log', model: 'auditLog', dateField: 'createdAt' },
  { key: 'backup_log', model: 'backupLog', dateField: 'startedAt' },
];

const RESTORE_ORDER = [
  'roles',
  'app_settings',
  'users',
  'mechanics',
  'clients',
  'service_categories',
  'services',
  'service_bays',
  'parts',
  'suppliers',
  'cars',
  'work_orders',
  'work_order_items',
  'payments',
  'work_order_approvals',
  'purchase_orders',
  'audit_log',
];

export function restoreTables() {
  return RESTORE_ORDER.map((key) => DUMP_TABLES.find((item) => item.key === key)).filter(Boolean);
}

export function toJson(value) {
  if (value == null) return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if (typeof value.toNumber === 'function') return Number(value.toString());
    if (Array.isArray(value)) return value.map(toJson);
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, toJson(nested)]));
  }
  return value;
}

export function prepareRow(table, row) {
  const data = { ...row };
  if (table.model === 'auditLog' && data.id != null) data.id = BigInt(data.id);
  if (table.model === 'backupLog' && data.id != null) data.id = Number(data.id);
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
      data[key] = new Date(value);
    }
  }
  return data;
}
