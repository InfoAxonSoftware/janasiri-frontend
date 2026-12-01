import { parseGuestQuickOrderDetails, getGuestQuickOrderItems, type GuestQuickOrderRequestSource } from '../../utils/guestQuickOrderDetails';

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-800">{value || '—'}</p>
    </div>
  );
}

function formatPrice(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function GuestQuickOrderDetails({ request }: { request: GuestQuickOrderRequestSource }) {
  if (request?.createdBy !== 'Quick Order Portal') {
    return (
      <pre className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-white p-3 font-sans text-sm text-slate-800">
        {request?.details || 'No additional details provided.'}
      </pre>
    );
  }

  const parsed = parseGuestQuickOrderDetails(request.details || '');
  // New orders use structured GuestItems snapshots. The parser remains as a fallback for legacy records.
  const items = getGuestQuickOrderItems(request);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <DetailValue label="Business name" value={request.customerName || ''} />
        <DetailValue label="Contact person" value={parsed.contactPerson} />
        <DetailValue label="Contact number" value={parsed.contactNumber} />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">Requested items</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {items.length} {items.length === 1 ? 'item' : 'items'} submitted
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            Guest order
          </span>
        </div>

        {items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-[940px] w-full table-fixed text-left text-xs sm:text-sm">
              <colgroup>
                <col className="w-[6%]" />
                <col className="w-[25%]" />
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-[8%]" />
                <col className="w-[14%]" />
                <col className="w-[8%]" />
                <col className="w-[15%]" />
              </colgroup>
              <thead className="bg-slate-50 text-[9px] font-semibold uppercase tracking-[0.06em] text-slate-500 sm:text-[10px]">
                <tr>
                  <th className="px-2 py-3 text-center">No</th>
                  <th className="px-3 py-3">Item descriptions</th>
                  <th className="px-2 py-3">Item code</th>
                  <th className="px-2 py-3">UOM</th>
                  <th className="px-2 py-3">Tax</th>
                  <th className="px-2 py-3 text-right">All Inc Price</th>
                  <th className="px-2 py-3 text-right">Qty</th>
                  <th className="px-2 py-3 text-right">Total Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => {
                  const totalPrice = item.totalPrice ?? (
                    item.allIncPrice == null ? null : item.allIncPrice * item.quantity
                  );
                  return (
                    <tr key={String(index) + item.description} className="text-slate-700">
                      <td className="px-2 py-3 text-center text-[11px] tabular-nums text-slate-400">{index + 1}</td>
                      <td className="break-words px-3 py-3 font-medium text-slate-800">{item.description}</td>
                      <td className="break-words px-2 py-3">{item.itemCode || '—'}</td>
                      <td className="break-words px-2 py-3">{item.uom || '—'}</td>
                      <td className="break-words px-2 py-3">{item.taxCode || '—'}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{formatPrice(item.allIncPrice)}</td>
                      <td className="px-2 py-3 text-right font-semibold tabular-nums">{item.quantity.toLocaleString()}</td>
                      <td className="px-2 py-3 text-right font-bold tabular-nums text-slate-900">{formatPrice(totalPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-4 py-5 text-sm text-slate-500">Item details are not available in the saved request.</p>
        )}
      </div>
    </div>
  );
}
