import { useEffect, useState } from 'react';
import { BookOpen, Info } from 'lucide-react';
import type { ExamQuestion } from '@/data/questions';
import { loadQuestionPages, type BookPageText } from '@/lib/bookPages';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; pages: BookPageText[] };

type BookAnswerProps = { question: ExamQuestion };

export function BookAnswer({ question }: BookAnswerProps) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const isExternal = question.volume === 'External';

  useEffect(() => {
    if (isExternal) return;
    let cancelled = false;
    setState({ status: 'loading' });
    loadQuestionPages(question.volume, question.pdfPages)
      .then((pages: BookPageText[]) => {
        if (!cancelled) setState({ status: 'ready', pages });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [question.volume, question.pdfPages, isExternal]);

  return (
    <div className="mt-5 rounded-2xl border border-[#dfe8df] bg-white">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <div className="flex items-center gap-2 text-[#477c59]">
          <BookOpen size={17} />
          <p className="text-xs font-bold uppercase tracking-[0.14em]">Book answer</p>
        </div>
        {!isExternal && state.status === 'ready' && (
          <span className="text-xs font-medium text-[#8b9990]">
            {state.pages.length} {state.pages.length === 1 ? 'page' : 'pages'}
          </span>
        )}
      </div>

      <div className="mx-5 mt-3 flex items-start gap-2 rounded-xl bg-[#f3f6f1] px-3 py-2.5 text-xs leading-5 text-[#718078]">
        <Info size={15} className="mt-0.5 shrink-0 text-[#9aab9d]" />
        <span>{question.coverage}</span>
      </div>

      {isExternal && (
        <p className="px-5 pb-5 pt-4 text-sm leading-6 text-[#718078]">
          This topic is outside the four volumes, so there is no book text for it. Use the official source named in the guide note.
        </p>
      )}

      {!isExternal && state.status === 'loading' && (
        <p className="px-5 pb-5 pt-4 text-sm text-[#8b9990]">Opening the book…</p>
      )}

      {!isExternal && state.status === 'error' && (
        <p className="px-5 pb-5 pt-4 text-sm leading-6 text-[#765d29]">The book text could not be loaded. Please reload the page.</p>
      )}

      {!isExternal && state.status === 'ready' && (
        <div key={question.id} data-testid="book-text" lang="kk" className="mt-4 border-t border-[#e6ece6] lg:max-h-[68vh] lg:overflow-y-auto">
          {state.pages.map((page: BookPageText) => (
            <section key={page.pdfPage} className="border-b border-[#edf1ed] last:border-b-0">
              <h3 className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#f3f6f1]/95 px-5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#526158] backdrop-blur">
                <span>
                  {question.volume} · book p. {page.bookPage}
                </span>
                {page.bookPage !== page.pdfPage && <span className="font-medium text-[#9aa69d]">PDF p. {page.pdfPage}</span>}
              </h3>
              <div className="space-y-3 px-5 py-4 text-[15px] leading-7 text-[#263b31]">
                {page.paragraphs.map((paragraph: string, index: number) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
          {state.pages.length === 0 && <p className="px-5 py-4 text-sm text-[#8b9990]">No text was found on the mapped pages.</p>}
        </div>
      )}
    </div>
  );
}
