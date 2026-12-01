import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Loader2, Search } from 'lucide-react';
import { productsApi, type PublicProductOption } from '../../services/api/productsApi';

type Props = {
  value: string;
  selectedProductId: string;
  onQueryChange: (value: string) => void;
  onSelect: (product: PublicProductOption) => void;
  compact?: boolean;
};

export default function GuestProductAutocomplete({ value, selectedProductId, onQueryChange, onSelect, compact = false }: Props) {
  const [results, setResults] = useState<PublicProductOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);
  const [popupRect, setPopupRect] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsLoading(false);
      setError('');
      return;
    }

    // Focusing the field shows the catalogue immediately, including when
    // replacing an already selected product. Typing then filters the list.
    const query = selectedProductId ? '' : value.trim();
    setResults([]);
    let active = true;

    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await productsApi.publicSearch(query);
        if (active) {
          setResults(response.data.data || []);
        }
      } catch {
        if (active) {
          setResults([]);
          setError('Product search is temporarily unavailable. Please try again.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }, query.length === 0 ? 0 : 180);
  return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [value, selectedProductId, isOpen]);
  useEffect(() => {
    if (!isOpen || !compact) return;
    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (rect) setPopupRect({ top: rect.bottom + 5, left: rect.left, width: rect.width });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, compact]);

  return (
    <div className="relative min-w-0">
      <div ref={anchorRef} className="relative">
        <Search size={compact ? 13 : 15} className={"pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#92978c] " + (compact ? "left-2.5" : "left-3")} />
        <input
          value={value}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
          placeholder="Search product name or code..."
          autoComplete="off"
          className={(compact ? "h-9 rounded-md pl-8 pr-8 text-left text-[12px] placeholder:text-left" : "h-[54px] rounded-xl pl-9 pr-9 text-[14px]") + " w-full min-w-0 border border-[#e2dfd6] bg-[#fffdfa] font-medium text-[#252a24] outline-none transition placeholder:font-normal placeholder:text-[#92978c] focus:border-[#bd674d] focus:bg-white focus:ring-4 focus:ring-[#bd674d]/[0.09]"}
          aria-label="Search product description"
          aria-expanded={isOpen}
          role="combobox"
          aria-autocomplete="list"
        />
        {isLoading && <Loader2 size={compact ? 13 : 15} className={"absolute top-1/2 -translate-y-1/2 animate-spin text-[#8b927f] " + (compact ? "right-2.5" : "right-3")} />}
        {selectedProductId && <Check size={compact ? 14 : 16} className={"absolute top-1/2 -translate-y-1/2 text-[#647454] " + (compact ? "right-2.5" : "right-3")} />}
      </div>

      {isOpen && (
        (() => {
          const dropdown = (
            <div
              className={(compact ? "z-[1000] max-h-64 rounded-xl border border-[#e4e1d8] bg-white p-1.5 shadow-[0_14px_35px_rgba(37,42,36,0.14)]" : "absolute left-0 right-0 top-[calc(100%+5px)] z-50 max-h-64 rounded-xl border border-[#e4e1d8] bg-white p-1.5 shadow-[0_14px_35px_rgba(37,42,36,0.14)]") + " overflow-y-auto"}
              style={compact && popupRect ? { position: 'fixed', top: popupRect.top, left: popupRect.left, width: popupRect.width } : undefined}
            >
              {isLoading && results.length === 0 ? (
                <p className="px-3 py-3 text-xs text-[#858b80]">Loading products...</p>
              ) : error ? (
                <p className="px-3 py-3 text-xs text-[#b9573d]">{error}</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-3 text-xs text-[#858b80]">
                  {selectedProductId || value.trim().length === 0
                    ? 'No products available in the current catalogue.'
                    : 'No matching products found.'}
                </p>
              ) : (
                results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onSelect(product);
                      setIsOpen(false);
                    }}
                    className="flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition hover:bg-[#f5f6f1] focus:bg-[#f5f6f1] focus:outline-none"
                  >
                    <span className="text-[13px] font-semibold text-[#30382d]">{product.name}</span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#858b80]">
                      <span>Item Code: {product.sku}</span>
                      <span>UOM: {product.uom || '—'}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          );
          return compact ? (popupRect ? createPortal(dropdown, document.body) : null) : dropdown;
        })()
      )}
    </div>
  );
}
