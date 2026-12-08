import { useEffect, useRef, useState, type UIEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Search } from 'lucide-react';
import { productsApi, type PublicProductOption } from '../../services/api/productsApi';

type Props = {
  value: string;
  selectedProductId: string;
  onQueryChange: (value: string) => void;
  onSelect: (product: PublicProductOption) => void;
  compact?: boolean;
};

const PAGE_SIZE = 10;
const SCROLL_LOAD_THRESHOLD = 48;

export default function GuestProductAutocomplete({
  value,
  selectedProductId,
  onQueryChange,
  onSelect,
  compact = false,
}: Props) {
  const [results, setResults] = useState<PublicProductOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const searchVersionRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const [popupRect, setPopupRect] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    const requestVersion = ++searchVersionRef.current;

    if (!isOpen) {
      setIsLoading(false);
      setIsLoadingMore(false);
      setError('');
      setLoadMoreError('');
      loadingMoreRef.current = false;
      return;
    }

    // Focusing the field shows the catalogue immediately, including when
    // replacing an already selected product. Typing then filters the list.
    const query = selectedProductId ? '' : value.trim();
    setResults([]);
    setPage(1);
    setTotalCount(0);
    setHasMore(false);
    setError('');
    setLoadMoreError('');
    setIsLoading(true);
    setIsLoadingMore(false);
    loadingMoreRef.current = false;

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await productsApi.publicSearch(query, 1, PAGE_SIZE);
        const data = response.data.data;

        if (active && requestVersion === searchVersionRef.current) {
          setResults(data?.items ?? []);
          setPage(data?.page ?? 1);
          setTotalCount(data?.totalCount ?? 0);
          setHasMore(Boolean(data?.hasNextPage));
        }
      } catch {
        if (active && requestVersion === searchVersionRef.current) {
          setResults([]);
          setError('Product search is temporarily unavailable. Please try again.');
        }
      } finally {
        if (active && requestVersion === searchVersionRef.current) {
          setIsLoading(false);
        }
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

  const loadMore = async () => {
    if (!isOpen || !hasMore || isLoading || loadingMoreRef.current) return;

    const requestVersion = searchVersionRef.current;
    const query = selectedProductId ? '' : value.trim();
    const nextPage = page + 1;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const response = await productsApi.publicSearch(query, nextPage, PAGE_SIZE);
      const data = response.data.data;

      if (requestVersion !== searchVersionRef.current || !data) return;

      setResults((current) => {
        const existingIds = new Set(current.map((product) => product.id));
        const nextItems = (data.items ?? []).filter((product) => !existingIds.has(product.id));
        return [...current, ...nextItems];
      });
      setPage(data.page ?? nextPage);
      setTotalCount(data.totalCount ?? totalCount);
      setHasMore(Boolean(data.hasNextPage));
    } catch {
      if (requestVersion === searchVersionRef.current) {
        setLoadMoreError('Could not load more products. Please try again.');
      }
    } finally {
      if (requestVersion === searchVersionRef.current) {
        loadingMoreRef.current = false;
        setIsLoadingMore(false);
      }
    }
  };

  const handleDropdownScroll = (event: UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollHeight - scrollTop - clientHeight <= SCROLL_LOAD_THRESHOLD) {
      void loadMore();
    }
  };

  return (
    <div className="relative min-w-0">
      <div ref={anchorRef} className="relative">
        <Search
          size={compact ? 13 : 15}
          className={"pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#92978c] " + (compact ? "left-2.5" : "left-3")}
        />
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
          aria-controls="guest-product-search-results"
          role="combobox"
          aria-autocomplete="list"
        />
        {isLoading && (
          <Loader2
            size={compact ? 13 : 15}
            className={"absolute top-1/2 -translate-y-1/2 animate-spin text-[#8b927f] " + (compact ? "right-2.5" : "right-3")}
          />
        )}
        {selectedProductId && (
          <Check
            size={compact ? 14 : 16}
            className={"absolute top-1/2 -translate-y-1/2 text-[#647454] " + (compact ? "right-2.5" : "right-3")}
          />
        )}
      </div>

      {isOpen && (
        (() => {
          const dropdown = (
            <div
              id="guest-product-search-results"
              data-testid="guest-product-dropdown"
              role="listbox"
              aria-label="Product search results"
              onScroll={handleDropdownScroll}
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
                <>
                  {results.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      role="option"
                      aria-selected={product.id === selectedProductId}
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
                  ))}

                  <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#eeeae2] px-2 py-2">
                    <span className="text-[10px] text-[#858b80]">
                      Showing {results.length} of {totalCount}
                    </span>
                    {hasMore ? (
                      <button
                        type="button"
                        disabled={isLoadingMore}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => void loadMore()}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#647454] transition hover:bg-[#f0f3eb] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isLoadingMore ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <ChevronDown size={12} />
                        )}
                        {isLoadingMore ? 'Loading...' : loadMoreError ? 'Retry' : 'Load more'}
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#858b80]">All results loaded</span>
                    )}
                  </div>
                  {loadMoreError && (
                    <p className="px-2 pb-1 text-[10px] text-[#b9573d]">{loadMoreError}</p>
                  )}
                </>
              )}
            </div>
          );

          return compact ? (popupRect ? createPortal(dropdown, document.body) : null) : dropdown;
        })()
      )}
    </div>
  );
}
