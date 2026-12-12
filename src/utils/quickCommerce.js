export const FREE_DELIVERY_THRESHOLD = 199;
export const EXPRESS_DELIVERY_FEE = 25;

export const DARK_STORE_HUBS = [
  {
    id: 'blr-indiranagar',
    area: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    postalCode: '560038',
    hubName: 'Indiranagar Dark Store (0.8 km)',
    etaRange: '10–14 mins',
    etaMins: 12,
  },
  {
    id: 'blr-koramangala',
    area: 'Koramangala 4th Block, Bengaluru',
    city: 'Bengaluru',
    postalCode: '560034',
    hubName: 'Koramangala Micro-Hub (1.1 km)',
    etaRange: '12–16 mins',
    etaMins: 14,
  },
  {
    id: 'bom-bandra',
    area: 'Bandra West, Mumbai',
    city: 'Mumbai',
    postalCode: '400050',
    hubName: 'Bandra Express Pod (0.9 km)',
    etaRange: '11–15 mins',
    etaMins: 13,
  },
  {
    id: 'del-hauzkhas',
    area: 'Hauz Khas, New Delhi',
    city: 'New Delhi',
    postalCode: '110016',
    hubName: 'South Delhi Dark Store (1.4 km)',
    etaRange: '14–18 mins',
    etaMins: 16,
  },
  {
    id: 'pun-koregaon',
    area: 'Koregaon Park, Pune',
    city: 'Pune',
    postalCode: '411001',
    hubName: 'Koregaon Park Express Hub (1.2 km)',
    etaRange: '12–18 mins',
    etaMins: 15,
  },
];

export const ORDER_STATUS_LABELS = {
  pending: 'Order Placed',
  confirmed: 'Hub Confirmed',
  packed: 'Packing at Dark Store',
  shipped: 'Rider On the Way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function getStatusLabel(status) {
  return ORDER_STATUS_LABELS[status] || status;
}

export function getCountdownInfo(order, nowMs = Date.now()) {
  const etaMins = Math.min(20, Math.max(10, Number(order.eta_minutes) || 15));
  let targetMs;
  if (order.estimated_delivery_at) {
    targetMs = Date.parse(order.estimated_delivery_at);
  }
  if (!targetMs || Number.isNaN(targetMs)) {
    const createdStr = order.created_at?.endsWith('Z') ? order.created_at : `${order.created_at}Z`;
    const createdMs = Date.parse(createdStr) || nowMs;
    targetMs = createdMs + etaMins * 60 * 1000;
  }

  const remainingMs = Math.max(0, targetMs - nowMs);
  const mins = Math.floor(remainingMs / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);
  return {
    etaMins,
    remainingMs,
    arrivingSoon: remainingMs <= 120000,
    formatted: remainingMs === 0 ? 'Arriving any moment!' : `${mins}m ${String(secs).padStart(2, '0')}s`,
  };
}
