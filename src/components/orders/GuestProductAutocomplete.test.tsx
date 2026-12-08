import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GuestProductAutocomplete from './GuestProductAutocomplete';
import { productsApi, type PublicProductOption, type PublicProductSearchPage } from '../../services/api/productsApi';

vi.mock('../../services/api/productsApi', () => ({
  productsApi: {
    publicSearch: vi.fn(),
  },
}));

const publicSearch = vi.mocked(productsApi.publicSearch);

function createItems(start: number, count: number): PublicProductOption[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `product-${start + index}`,
    name: `Butter product ${start + index}`,
    sku: `SKU-${start + index}`,
    uom: '1 x 10g',
  }));
}

function pageResponse(
  items: PublicProductOption[],
  page: number,
  totalCount: number,
  hasNextPage: boolean,
): Awaited<ReturnType<typeof productsApi.publicSearch>> {
  const data: PublicProductSearchPage = {
    items,
    page,
    pageSize: 10,
    totalCount,
    totalPages: Math.ceil(totalCount / 10),
    hasPreviousPage: page > 1,
    hasNextPage,
  };

  return { data: { success: true, data } } as Awaited<ReturnType<typeof productsApi.publicSearch>>;
}

function renderAutocomplete() {
  const onQueryChange = vi.fn();
  const onSelect = vi.fn();

  render(
    <GuestProductAutocomplete
      value="butter"
      selectedProductId=""
      onQueryChange={onQueryChange}
      onSelect={onSelect}
    />,
  );

  fireEvent.focus(screen.getByRole('combobox'));
  return { onSelect, onQueryChange };
}

beforeEach(() => {
  publicSearch.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('GuestProductAutocomplete pagination', () => {
  it('loads the next page automatically when the dropdown is scrolled near the bottom', async () => {
    publicSearch
      .mockResolvedValueOnce(pageResponse(createItems(1, 10), 1, 12, true))
      .mockResolvedValueOnce(pageResponse(
        [
          { id: 'highland-10g', name: 'Highland Salted Butter 10g', sku: 'MPL001', uom: '100 x 10g' },
          { id: 'butter-12', name: 'Butter product 12', sku: 'SKU-12', uom: '1 x 10g' },
        ],
        2,
        12,
        false,
      ));

    renderAutocomplete();

    await screen.findByText('Butter product 1');
    expect(publicSearch).toHaveBeenCalledWith('butter', 1, 10);
    expect(screen.getByText('Showing 10 of 12')).toBeTruthy();

    const dropdown = screen.getByTestId('guest-product-dropdown');
    Object.defineProperties(dropdown, {
      scrollHeight: { configurable: true, value: 480 },
      clientHeight: { configurable: true, value: 256 },
      scrollTop: { configurable: true, value: 224 },
    });
    fireEvent.scroll(dropdown);

    await screen.findByText('Highland Salted Butter 10g');
    await waitFor(() => expect(publicSearch).toHaveBeenLastCalledWith('butter', 2, 10));
    expect(screen.getByText('Showing 12 of 12')).toBeTruthy();
    expect(screen.getByText('All results loaded')).toBeTruthy();
  });

  it('keeps a Load more button as a manual fallback', async () => {
    publicSearch
      .mockResolvedValueOnce(pageResponse(createItems(1, 10), 1, 11, true))
      .mockResolvedValueOnce(pageResponse(createItems(11, 1), 2, 11, false));

    renderAutocomplete();

    await screen.findByText('Butter product 1');
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    await screen.findByText('Butter product 11');
    expect(publicSearch).toHaveBeenLastCalledWith('butter', 2, 10);
    expect(screen.getByText('Showing 11 of 11')).toBeTruthy();
  });
});
