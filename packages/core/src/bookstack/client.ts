import { i18n } from '@/core/env';
import { actionSteps, isBlock, stepNumbers, variantLabel } from '@/core/guides/blocks';
import { sanitizeGuideTitle } from '@/core/guides/title';
import type { Guide, Screenshot, Step } from '@/core/guides/types';
import { renderScreenshot } from '@/core/screenshot/render';

export interface BookStackSettings {
  baseUrl: string;
  tokenId: string;
  tokenSecret: string;
}

export interface BookStackBook {
  id: number;
  name: string;
  slug: string;
}

export interface BookStackChapter {
  id: number;
  book_id: number;
  name: string;
  slug: string;
}

export interface BookStackDestination {
  bookId: number;
  chapterId?: number;
}

export interface BookStackResponse {
  status: number;
  text: string;
}

export type BookStackFetch = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string | Uint8Array },
) => Promise<BookStackResponse>;

export class BookStackError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'BookStackError';
  }
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) throw new BookStackError(i18n.t('bookstack.errorNoUrl'));
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new BookStackError(i18n.t('bookstack.errorBadUrl'));
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new BookStackError(i18n.t('bookstack.errorBadUrl'));
  }
  return trimmed.replace(/\/api$/, '');
}

export const defaultBookStackFetch: BookStackFetch = async (url, init) => {
  const response = await fetch(url, {
    method: init.method,
    headers: init.headers,
    body: init.body as BodyInit | undefined,
  });
  return { status: response.status, text: await response.text() };
};

interface ClientOptions {
  settings: BookStackSettings;
  fetchFn?: BookStackFetch;
}

async function request<T>(
  { settings, fetchFn = defaultBookStackFetch }: ClientOptions,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const base = normalizeBaseUrl(settings.baseUrl);
  let response: BookStackResponse;
  try {
    response = await fetchFn(`${base}/api${path}`, {
      method,
      headers: {
        Authorization: `Token ${settings.tokenId.trim()}:${settings.tokenSecret.trim()}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new BookStackError(
      i18n.t('bookstack.errorNetwork', [error instanceof Error ? error.message : String(error)]),
    );
  }
  return parseResponse<T>(response);
}

function parseResponse<T>(response: BookStackResponse): T {
  let data: unknown = null;
  try {
    data = response.text ? JSON.parse(response.text) : null;
  } catch {
    data = null;
  }
  if (response.status < 200 || response.status >= 300) {
    const message =
      (data as { error?: { message?: string } } | null)?.error?.message ??
      i18n.t('bookstack.errorHttp', [String(response.status)]);
    throw new BookStackError(message, response.status);
  }
  return data as T;
}

async function listAll<T>(options: ClientOptions, path: string): Promise<T[]> {
  const items: T[] = [];
  let offset = 0;
  for (;;) {
    const sep = path.includes('?') ? '&' : '?';
    const page = await request<{ data: T[]; total: number }>(options, 'GET', `${path}${sep}count=500&offset=${offset}`);
    items.push(...page.data);
    offset += page.data.length;
    if (page.data.length === 0 || offset >= page.total) return items;
  }
}

export async function testBookStackConnection(options: ClientOptions): Promise<string> {
  const system = await request<{ version?: string }>(options, 'GET', '/system');
  return system.version ?? '';
}

export function listBooks(options: ClientOptions): Promise<BookStackBook[]> {
  return listAll<BookStackBook>(options, '/books?sort=%2Bname');
}

export function listChapters(options: ClientOptions, bookId: number): Promise<BookStackChapter[]> {
  return listAll<BookStackChapter>(options, `/chapters?filter[book_id]=${bookId}&sort=%2Bpriority`);
}

const placeholder = (stepId: string) => `<!-- mimik-screenshot:${stepId} -->`;

export function buildBookStackMarkdown(guide: Guide, steps: Step[], imageMarkdown: Map<string, string>): string {
  const numbers = stepNumbers(steps);
  const lines: string[] = [];
  if (guide.description) lines.push(guide.description, '');
  lines.push(`## ${i18n.t('export.toc')}`, '');
  for (const step of steps) {
    if (step.blockType === 'heading') lines.push(`- **${step.description}**`);
    else if (!isBlock(step)) {
      const num = String(numbers.get(step.id) ?? 0).padStart(2, '0');
      lines.push(`- ${num} ${step.description.split('\n')[0]}`);
    }
  }
  lines.push('');
  for (const step of steps) {
    if (step.blockType === 'heading') {
      lines.push(`## ${step.description}`, '');
      continue;
    }
    if (isBlock(step)) {
      const label = variantLabel(step.calloutVariant ?? 'info');
      const body = step.description.split('\n').map((line) => (line ? `> ${line}` : '>'));
      lines.push(`> **${label}**`, '>', ...body, '');
      continue;
    }
    const num = String(numbers.get(step.id) ?? 0).padStart(2, '0');
    lines.push(`## ${num} ${step.description}`, '');
    const image = imageMarkdown.get(step.id);
    if (image) {
      const match = image.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      lines.push(
        match
          ? `<img src="${match[2]}" alt="${match[1]}" style="border: 2px solid #4D4D4D; max-width: 100%;">`
          : image,
        '',
      );
    }
  }
  void actionSteps;
  return lines.join('\n');
}

function multipartBody(
  fields: Record<string, string>,
  fileField: string,
  fileName: string,
  fileType: string,
  fileBytes: Uint8Array,
): { body: Uint8Array; contentType: string } {
  const boundary = `----mimik-bookstack-${Math.random().toString(36).slice(2)}`;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  for (const [name, value] of Object.entries(fields)) {
    chunks.push(encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
  }
  chunks.push(
    encoder.encode(
      `--${boundary}\r\nContent-Disposition: form-data; name="${fileField}"; filename="${fileName}"\r\nContent-Type: ${fileType}\r\n\r\n`,
    ),
  );
  chunks.push(fileBytes);
  chunks.push(encoder.encode(`\r\n--${boundary}--\r\n`));
  const body = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return { body, contentType: `multipart/form-data; boundary=${boundary}` };
}

export interface PublishResult {
  pageId: number;
  pageUrl: string;
}

export async function publishGuideToBookStack(args: {
  settings: BookStackSettings;
  fetchFn?: BookStackFetch;
  guide: Guide;
  steps: Step[];
  screenshots: Map<string, Screenshot>;
  destination: BookStackDestination;
  bookSlug?: string;
  existingPageId?: number;
  renderImage?: (screenshot: Screenshot) => Promise<Blob>;
}): Promise<PublishResult> {
  const options: ClientOptions = { settings: args.settings, fetchFn: args.fetchFn };
  const base = normalizeBaseUrl(args.settings.baseUrl);
  const title = sanitizeGuideTitle(args.guide.title).slice(0, 255);
  const withShots = args.steps.filter((step) => !isBlock(step) && args.screenshots.has(step.id));

  const placeholderMarkdown = new Map(withShots.map((step) => [step.id, placeholder(step.id)]));
  const draft = buildBookStackMarkdown(args.guide, args.steps, placeholderMarkdown);

  let pageId = args.existingPageId;
  let slug = '';
  if (pageId) {
    const updated = await request<{ id: number; slug: string }>(options, 'PUT', `/pages/${pageId}`, {
      name: title,
      markdown: draft,
      ...(args.destination.chapterId
        ? { chapter_id: args.destination.chapterId }
        : { book_id: args.destination.bookId }),
    });
    slug = updated.slug;
  } else {
    const created = await request<{ id: number; slug: string }>(options, 'POST', '/pages', {
      name: title,
      markdown: draft,
      ...(args.destination.chapterId
        ? { chapter_id: args.destination.chapterId }
        : { book_id: args.destination.bookId }),
    });
    pageId = created.id;
    slug = created.slug;
  }

  const imageMarkdown = new Map<string, string>();
  const render = args.renderImage ?? renderScreenshot;
  for (const step of withShots) {
    const screenshot = args.screenshots.get(step.id);
    if (!screenshot) continue;
    const blob = await render(screenshot);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const { body, contentType } = multipartBody(
      { type: 'gallery', uploaded_to: String(pageId), name: `${title}-${step.id}`.slice(0, 180) },
      'image',
      `step-${step.id}.png`,
      blob.type || 'image/png',
      bytes,
    );
    let response: BookStackResponse;
    try {
      response = await (args.fetchFn ?? defaultBookStackFetch)(`${base}/api/image-gallery`, {
        method: 'POST',
        headers: {
          Authorization: `Token ${args.settings.tokenId.trim()}:${args.settings.tokenSecret.trim()}`,
          'Content-Type': contentType,
          Accept: 'application/json',
        },
        body,
      });
    } catch (error) {
      throw new BookStackError(
        i18n.t('bookstack.errorNetwork', [error instanceof Error ? error.message : String(error)]),
      );
    }
    const uploaded = parseResponse<{ url: string; content?: { markdown?: string } }>(response);
    imageMarkdown.set(step.id, uploaded.content?.markdown ?? `![](${uploaded.url})`);
  }

  const finalMarkdown = buildBookStackMarkdown(args.guide, args.steps, imageMarkdown);
  const updated = await request<{ id: number; slug: string }>(options, 'PUT', `/pages/${pageId}`, {
    name: title,
    markdown: finalMarkdown,
  });
  slug = updated.slug || slug;
  const pageUrl = args.bookSlug
    ? `${base}/books/${args.bookSlug}/page/${slug}`
    : `${base}/search?term=${encodeURIComponent(title)}`;
  return { pageId, pageUrl };
}
