import { emptyWish, shopFromUrl, wishToColumns } from '@/features/wish-form';

describe('wishToColumns (AC-3.1.2)', () => {
  it('requires a category', () => {
    const r = wishToColumns(emptyWish());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.category).toBe('Choose a category');
  });

  it('rejects a link without http(s)', () => {
    const r = wishToColumns({ ...emptyWish(), category: 'top', url: 'zalando.sk/item' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.url).toBe('Paste a full link starting with https://');
  });

  it('fills the shop from the link and parses the price', () => {
    const r = wishToColumns({
      ...emptyWish(30),
      category: 'shoes',
      url: 'https://www.zalando.sk/nike-air-max.html',
      price: '129,95',
    });
    expect(r).toEqual({
      ok: true,
      columns: expect.objectContaining({
        shop: 'Zalando',
        price_cents: 12995,
        cooloff_days: 30,
        url: 'https://www.zalando.sk/nike-air-max.html',
      }),
    });
  });
});

it('shopFromUrl', () => {
  expect(shopFromUrl('https://m.hm.com/sk_sk/product.html')).toBe('Hm');
  expect(shopFromUrl('https://www.cos.com/x')).toBe('Cos');
  expect(shopFromUrl('not a url')).toBe('');
});
