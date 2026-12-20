import {
  type BookStackBook,
  type BookStackChapter,
  type BookStackSettings as Settings,
  listBooks,
  listChapters,
  publishGuideToBookStack,
} from '@mimik/core/bookstack/client';
import { i18n, localStorage } from '@mimik/core/env';
import type { Guide, Screenshot, Step } from '@mimik/core/guides/types';
import { BookUp, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/button';
import { resolveBookStackFetch } from './fetch-bridge';

interface Props {
  guide: Guide;
  steps: Step[];
  screenshots: Map<string, Screenshot>;
}

export function BookStackPublish({ guide, steps, screenshots }: Props) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [books, setBooks] = useState<BookStackBook[]>([]);
  const [chapters, setChapters] = useState<BookStackChapter[]>([]);
  const [bookId, setBookId] = useState<number | null>(null);
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pageUrl, setPageUrl] = useState('');

  const fail = (err: unknown) => setError(err instanceof Error ? err.message : String(err));

  const start = async () => {
    setOpen(true);
    setError('');
    setPageUrl('');
    const stored = await localStorage.get(['bookstack']);
    if (!stored.bookstack) {
      setSettings(null);
      return;
    }
    setSettings(stored.bookstack);
    setBusy(true);
    try {
      const list = await listBooks({ settings: stored.bookstack, fetchFn: resolveBookStackFetch() });
      setBooks(list);
      if (list[0]) await chooseBook(stored.bookstack, list[0].id);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const chooseBook = async (current: Settings, id: number) => {
    setBookId(id);
    setChapterId(null);
    try {
      setChapters(await listChapters({ settings: current, fetchFn: resolveBookStackFetch() }, id));
    } catch (err) {
      fail(err);
    }
  };

  const publish = async () => {
    if (!settings || bookId === null) return;
    setBusy(true);
    setError('');
    try {
      const stored = await localStorage.get(['bookstackPages']);
      const pages = stored.bookstackPages ?? {};
      const result = await publishGuideToBookStack({
        settings,
        fetchFn: resolveBookStackFetch(),
        guide,
        steps,
        screenshots,
        destination: { bookId, chapterId: chapterId ?? undefined },
        bookSlug: books.find((book) => book.id === bookId)?.slug,
        existingPageId: pages[guide.id],
      });
      await localStorage.set({ bookstackPages: { ...pages, [guide.id]: result.pageId } });
      setPageUrl(result.pageUrl);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => void start()}
        className="w-full justify-start gap-2 border border-border hover:border-accent"
      >
        <BookUp size={14} />
        {i18n.t('bookstack.publish')}
      </Button>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border border-border p-2.5">
      <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
        <BookUp size={14} />
        {i18n.t('bookstack.publish')}
      </div>
      {!settings ? (
        <p className="text-[11px] leading-snug text-muted-foreground">{i18n.t('bookstack.notConfigured')}</p>
      ) : busy && books.length === 0 ? (
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Loader2 size={12} className="animate-spin" />
          {i18n.t('bookstack.loadingBooks')}
        </p>
      ) : (
        <>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-foreground">
              {i18n.t('bookstack.chooseBook')}
            </span>
            <select
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-[12px]"
              value={bookId ?? ''}
              onChange={(event) => void chooseBook(settings, Number(event.target.value))}
            >
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-foreground">
              {i18n.t('bookstack.chooseChapter')}
            </span>
            <select
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-[12px]"
              value={chapterId ?? ''}
              onChange={(event) => setChapterId(event.target.value ? Number(event.target.value) : null)}
            >
              <option value="">{i18n.t('bookstack.chapterNone')}</option>
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </select>
          </label>
          <Button size="sm" className="w-full" disabled={busy || bookId === null} onClick={() => void publish()}>
            {busy ? i18n.t('bookstack.publishing') : i18n.t('bookstack.publish')}
          </Button>
        </>
      )}
      {pageUrl && (
        <p className="text-[11px] text-foreground">
          {i18n.t('bookstack.published')}{' '}
          <a className="underline" href={pageUrl} target="_blank" rel="noreferrer">
            {i18n.t('bookstack.openPage')}
          </a>
        </p>
      )}
      {error && <p className="text-[11px] leading-snug text-destructive">{error}</p>}
    </div>
  );
}
