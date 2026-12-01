export type GuestOrderItem = {
  description: string;
  itemCode?: string | null;
  uom?: string | null;
  taxCode?: string | null;
  allIncPrice?: number | null;
  totalPrice?: number | null;
  size?: string;
  brand?: string;
  quantity: number;
};

export type GuestQuickOrderSourceItem = {
  description?: string | null;
  itemCode?: string | null;
  uom?: string | null;
  taxCode?: string | null;
  allIncPrice?: number | null;
  totalPrice?: number | null;
  size?: string | null;
  brand?: string | null;
  quantity?: number | null;
};

export type GuestQuickOrderRequestSource = {
  createdBy?: string | null;
  customerName?: string | null;
  details?: string | null;
  items?: GuestQuickOrderSourceItem[] | null;
};

export type ParsedGuestOrder = {
  contactPerson: string;
  contactNumber: string;
  submittedVia: string;
  items: GuestOrderItem[];
};

export function parseGuestQuickOrderDetails(details: string): ParsedGuestOrder {
  const lines = (details || '').split(/\r?\n/);
  const readValue = (label: string) => {
    const prefix = label.toLowerCase() + ':';
    const line = lines.find((value) => value.trim().toLowerCase().startsWith(prefix));
    return line ? line.trim().slice(prefix.length).trim() : '';
  };

  const itemsStart = lines.findIndex((line) => line.trim().toUpperCase() === 'ORDER ITEMS');
  const items: GuestOrderItem[] = [];
  const itemPattern = /^\s*\d+\.\s*(.*?)\s*\|\s*Size:\s*(.*?)\s*\|\s*Brand:\s*(.*?)\s*\|\s*Quantity:\s*(\d+)\s*$/i;

  if (itemsStart >= 0) {
    lines.slice(itemsStart + 1).forEach((line) => {
      const match = line.match(itemPattern);
      if (!match) return;

      const cleanOptional = (value: string) =>
        value.trim().toLowerCase() === 'not specified' ? '' : value.trim();

      items.push({
        description: match[1].trim(),
        size: cleanOptional(match[2]),
        brand: cleanOptional(match[3]),
        quantity: Number(match[4]),
      });
    });
  }

  return {
    contactPerson: readValue('Contact person'),
    contactNumber: readValue('Contact number'),
    submittedVia: readValue('Submitted via') || 'Guest Order Form',
    items,
  };
}

/** Prefer structured catalogue item snapshots returned by the API; retain the details parser for legacy guest orders. */
export function getGuestQuickOrderItems(request: GuestQuickOrderRequestSource | null | undefined): GuestOrderItem[] {
  if (Array.isArray(request?.items) && request.items.length > 0) {
    return request.items.map((item) => ({
      description: String(item.description ?? ''),
      itemCode: item.itemCode ?? null,
      uom: item.uom ?? null,
      taxCode: item.taxCode ?? null,
      allIncPrice: item.allIncPrice == null ? null : Number(item.allIncPrice),
      totalPrice: item.totalPrice == null ? null : Number(item.totalPrice),
      size: item.size ?? '',
      brand: item.brand ?? '',
      quantity: Number(item.quantity ?? 0),
    }));
  }

  return parseGuestQuickOrderDetails(request?.details || '').items;
}

/** Sum line totals using the stored All Inc Price × Qty; do not derive/recalculate All Inc Price. */
export function getGuestQuickOrderTotal(request: GuestQuickOrderRequestSource | null | undefined): number | null {
  const items = getGuestQuickOrderItems(request);
  const lineTotals = items
    .map((item) => item.totalPrice ?? (item.allIncPrice == null ? null : item.allIncPrice * item.quantity))
    .filter((value): value is number => value != null && Number.isFinite(value));
  return lineTotals.length > 0 ? lineTotals.reduce((sum, value) => sum + value, 0) : null;
}
