export const DUMP_TABLES = [
  { key: 'roles', model: 'role' },
  { key: 'app_settings', model: 'appSetting' },
  { key: 'service_categories', model: 'serviceCategory' },
  { key: 'parts', model: 'part' },
  { key: 'suppliers', model: 'supplier' },
  { key: 'service_bays', model: 'serviceBay' },
  { key: 'users', model: 'user' },
  { key: 'clients', model: 'client' },
  { key: 'mechanics', model: 'mechanic' },
  { key: 'services', model: 'service' },
  { key: 'cars', model: 'car' },
  { key: 'work_orders', model: 'workOrder' },
  { key: 'work_order_items', model: 'workOrderItem' },
  { key: 'payments', model: 'payment' },
  { key: 'purchase_orders', model: 'purchaseOrder' },
  { key: 'work_order_approvals', model: 'workOrderApproval' },
  { key: 'audit_log', model: 'auditLog' },
  { key: 'backup_log', model: 'backupLog' },
];

const DATE_KEYS = new Set([
  'createdAt',
  'startedAt',
  'finishedAt',
  'scheduledAt',
  'closedAt',
  'paidAt',
  'orderedAt',
  'receivedAt',
  'sentAt',
  'decidedAt',
  'pdConsentAt',
]);

export function jsonSafe(value) {
  if (value == null) return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && typeof value.toNumber === 'function') return value.toString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (typeof value === 'object') {
    const out = {};
    for (const [key, nested] of Object.entries(value)) {
      if (key === 'passwordHash') {
        out[key] = nested;
        continue;
      }
      out[key] = jsonSafe(nested);
    }
    return out;
  }
  return value;
}

export function reviveRow(model, row) {
  const out = { ...row };
  for (const [key, value] of Object.entries(out)) {
    if (DATE_KEYS.has(key) && typeof value === 'string') {
      out[key] = new Date(value);
    }
  }
  if (model === 'auditLog' && out.id != null) {
    out.id = BigInt(out.id);
  }
  return out;
}

export const TRUNCATE_SQL = `
TRUNCATE TABLE
  "work_order_items",
  "payments",
  "work_order_approvals",
  "work_orders",
  "purchase_orders",
  "cars",
  "mechanics",
  "services",
  "backup_log",
  "audit_log",
  "users",
  "clients",
  "service_bays",
  "parts",
  "suppliers",
  "service_categories",
  "app_settings",
  "roles"
RESTART IDENTITY CASCADE
`;

export const SEQUENCES = [
  ['roles', 'id_role'],
  ['clients', 'id_client'],
  ['service_categories', 'id_category'],
  ['parts', 'id_part'],
  ['suppliers', 'id_supplier'],
  ['service_bays', 'id_bay'],
  ['users', 'id_user'],
  ['cars', 'id_car'],
  ['services', 'id_service'],
  ['mechanics', 'id_mechanic'],
  ['work_orders', 'id_work_order'],
  ['work_order_items', 'id_item'],
  ['payments', 'id_payment'],
  ['purchase_orders', 'id_purchase'],
  ['audit_log', 'id_log'],
  ['work_order_approvals', 'id_approval'],
  ['backup_log', 'id_backup'],
];
