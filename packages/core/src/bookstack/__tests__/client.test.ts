import { describe, expect, it } from 'vitest';
import type { Guide, Screenshot, Step } from '@/core/guides/types';
import {
  type BookStackFetch,
  buildBookStackMarkdown,
  listBooks,
  normalizeBaseUrl,
  publishGuideToBookStack,
} from '../client';

const settings = { baseUrl: 'http://bookstack.local/', tokenId: 'id123', tokenSecret: 'secret456' };

const guide: Guide = {
  id: 'guide-1',
  title: '手順ガイド',
  createdAt: 0,
  updatedAt: 0,
  stepIds: [],
  starred: false,
  deletedAt: null,
};

const steps: Step[] = [
  {
    id: 'h1',
    guideId: 'guide-1',
    index: 0,
    description: '準備',
    action: 'click',
    url: '',
    timestamp: 0,
    blockType: 'heading',
  },
  { id: 's1', guideId: 'guide-1', index: 1, description: 'ボタンを押す', action: 'click', url: '', timestamp: 0 },
];

const screenshots = new Map<string, Screenshot>([
  ['s1', { id: 'shot-s1', stepId: 's1', blob: new Blob(['png']), mimeType: 'image/png', width: 10, height: 10 }],
]);

describe('normalizeBaseUrl', () => {
  it('strips trailing slash and /api', () => {
    expect(normalizeBaseUrl('http://bs.local/')).toBe('http://bs.local');
    expect(normalizeBaseUrl('http://bs.local/api')).toBe('http://bs.local');
    expect(normalizeBaseUrl('http://bs.local/sub/')).toBe('http://bs.local/sub');
  });
});

describe('listBooks', () => {
  it('sends token auth header', async () => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const fetchFn: BookStackFetch = async (url, init) => {
      calls.push({ url, headers: init.headers });
      return { status: 200, text: JSON.stringify({ data: [{ id: 1, name: '手順', slug: 'tejyun' }], total: 1 }) };
    };
    const books = await listBooks({ settings, fetchFn });
    expect(books).toHaveLength(1);
    expect(calls[0]?.url).toContain('http://bookstack.local/api/books');
    expect(calls[0]?.headers.Authorization).toBe('Token id123:secret456');
  });
});

describe('publishGuideToBookStack', () => {
  it('creates page, uploads image to gallery, rewrites link, updates page', async () => {
    const calls: { url: string; method: string; body?: string | Uint8Array }[] = [];
    const fetchFn: BookStackFetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body });
      if (url.endsWith('/api/pages') && init.method === 'POST') {
        return { status: 200, text: JSON.stringify({ id: 42, slug: 'guide' }) };
      }
      if (url.endsWith('/api/image-gallery')) {
        return {
          status: 200,
          text: JSON.stringify({
            id: 7,
            url: 'http://bookstack.local/uploads/7.png',
            content: { markdown: '![shot](http://bookstack.local/uploads/7.png)' },
          }),
        };
      }
      return { status: 200, text: JSON.stringify({ id: 42, slug: 'guide' }) };
    };
    const result = await publishGuideToBookStack({
      settings,
      fetchFn,
      guide,
      steps,
      screenshots,
      destination: { bookId: 3 },
      bookSlug: 'tejyun',
      renderImage: async () => new Blob(['png-bytes'], { type: 'image/png' }),
    });
    expect(result.pageId).toBe(42);
    expect(result.pageUrl).toBe('http://bookstack.local/books/tejyun/page/guide');
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'POST http://bookstack.local/api/pages',
      'POST http://bookstack.local/api/image-gallery',
      'PUT http://bookstack.local/api/pages/42',
    ]);
    const create = JSON.parse(String(calls[0]?.body)) as { book_id: number; markdown: string };
    expect(create.book_id).toBe(3);
    expect(create.markdown).toContain('<!-- mimik-screenshot:s1 -->');
    const upload = new TextDecoder().decode(calls[1]?.body as Uint8Array);
    expect(upload).toContain('name="uploaded_to"');
    expect(upload).toContain('42');
    expect(upload).toContain('name="type"');
    expect(upload).toContain('gallery');
    const update = JSON.parse(String(calls[2]?.body)) as { markdown: string };
    expect(update.markdown).toContain(
      '<img src="http://bookstack.local/uploads/7.png" alt="shot" style="border: 2px solid #4D4D4D; max-width: 100%;">',
    );
    expect(update.markdown).not.toContain('base64');
    expect(update.markdown).toContain('## 準備');
    expect(update.markdown).toContain('## 01 ボタンを押す');
  });

  it('re-publish updates the existing page', async () => {
    const methods: string[] = [];
    const fetchFn: BookStackFetch = async (_url, init) => {
      methods.push(init.method);
      return { status: 200, text: JSON.stringify({ id: 42, slug: 'guide' }) };
    };
    await publishGuideToBookStack({
      settings,
      fetchFn,
      guide,
      steps: [steps[1] as Step],
      screenshots: new Map(),
      destination: { bookId: 3, chapterId: 9 },
      existingPageId: 42,
    });
    expect(methods).toEqual(['PUT', 'PUT']);
  });

  it('surfaces BookStack error messages', async () => {
    const fetchFn: BookStackFetch = async () => ({
      status: 401,
      text: JSON.stringify({ error: { code: 401, message: 'Invalid token' } }),
    });
    await expect(listBooks({ settings, fetchFn })).rejects.toThrow('Invalid token');
  });
});

describe('buildBookStackMarkdown', () => {
  it('includes a TOC list', () => {
    const md = buildBookStackMarkdown(guide, steps, new Map());
    expect(md).toContain('- **準備**');
    expect(md).toContain('- 01 ボタンを押す');
  });
});
