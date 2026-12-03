export const WO_STATUS = Object.freeze({
  BOOKED: 'записан',
  ACCEPTED: 'принят',
  DIAGNOSIS: 'диагностика',
  APPROVAL: 'согласование',
  IN_PROGRESS: 'в работе',
  READY: 'готов',
  CLOSED: 'закрыт',
  CANCELLED: 'отменён',
});

export const OPEN_STATUSES = [
  WO_STATUS.BOOKED,
  WO_STATUS.ACCEPTED,
  WO_STATUS.DIAGNOSIS,
  WO_STATUS.APPROVAL,
  WO_STATUS.IN_PROGRESS,
  WO_STATUS.READY,
];

export const WO_APPROVAL_STATUS = Object.freeze({
  NOT_SENT: 'не отправлена',
  WAITING: 'ожидает',
  APPROVED: 'принята',
  REJECTED: 'отклонена',
});

export const APPROVAL_ROW_STATUS = Object.freeze({
  SENT: 'отправлена',
  APPROVED: 'принята',
  REJECTED: 'отклонена',
});

export const ESTIMATE_STATUSES = [WO_STATUS.ACCEPTED, WO_STATUS.DIAGNOSIS];
