import { cleanPageTitle, sharedWishFromIntent } from '@/features/share';

describe('sharedWishFromIntent (US-3.2)', () => {
  it('uses the web URL and page title from Safari', () => {
    expect(
      sharedWishFromIntent({
        webUrl: 'https://www.cos.com/sk/relaxed-wool-coat',
        text: null,
        meta: { title: 'Relaxed wool coat - Black | COS SK' },
        files: null,
      }),
    ).toEqual({
      url: 'https://www.cos.com/sk/relaxed-wool-coat',
      title: 'Relaxed wool coat - Black',
      imagePath: null,
    });
  });

  it('finds a link inside shared text', () => {
    expect(
      sharedWishFromIntent({
        webUrl: null,
        text: 'Look at this https://www.zalando.sk/item-123.html !',
        meta: null,
        files: null,
      })?.url,
    ).toBe('https://www.zalando.sk/item-123.html');
  });

  it('accepts a shared image', () => {
    expect(
      sharedWishFromIntent({
        webUrl: null,
        text: null,
        meta: null,
        files: [
          {
            path: '/private/var/mobile/share/x.jpg',
            mimeType: 'image/jpeg',
            fileName: 'x.jpg',
            size: 1,
            width: 1,
            height: 1,
            duration: null,
          },
        ],
      })?.imagePath,
    ).toBe('file:///private/var/mobile/share/x.jpg');
  });

  it('ignores shares without a link or an image', () => {
    expect(
      sharedWishFromIntent({ webUrl: null, text: 'hello', meta: null, files: null }),
    ).toBeNull();
  });
});

describe('cleanPageTitle', () => {
  it('drops the shop suffix', () => {
    expect(cleanPageTitle('Linen shirt | Zara Slovakia', 'https://www.zara.com/sk/x')).toBe(
      'Linen shirt',
    );
    expect(cleanPageTitle('Nike Air Max 90 – Zalando.sk', 'https://www.zalando.sk/x')).toBe(
      'Nike Air Max 90',
    );
  });
  it('keeps titles without a suffix and limits length', () => {
    expect(cleanPageTitle('Wool scarf', 'https://example.com')).toBe('Wool scarf');
    expect(cleanPageTitle('x'.repeat(200))).toHaveLength(80);
    expect(cleanPageTitle(null)).toBeNull();
  });
});
