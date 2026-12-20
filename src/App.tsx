import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Flag,
  GraduationCap,
  Info,
  Library,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { examQuestions, type ExamQuestion, type ProgressStatus, type Volume, volumeMeta } from '@/data/questions';
import { supabase } from '@/lib/supabase';

type VolumeFilter = 'All' | Volume;
type StatusFilter = 'all' | ProgressStatus;

type ProgressRow = {
  question_id: string;
  status: ProgressStatus;
};

const volumeFilters: VolumeFilter[] = ['All', 'Vol 1', 'Vol 2', 'Vol 3', 'Vol 4', 'External'];
const statusFilters: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All questions' },
  { id: 'not_started', label: 'Not started' },
  { id: 'reviewing', label: 'Reviewing' },
  { id: 'ready', label: 'Ready' },
];

const statusCopy: Record<ProgressStatus, { label: string; shortLabel: string }> = {
  not_started: { label: 'Not started', shortLabel: 'Not started' },
  reviewing: { label: 'Reviewing', shortLabel: 'Reviewing' },
  ready: { label: 'Ready', shortLabel: 'Ready' },
};

function App() {
  const [progress, setProgress] = useState<Record<string, ProgressStatus>>({});
  const [selectedId, setSelectedId] = useState('A1');
  const [search, setSearch] = useState('');
  const [volume, setVolume] = useState<VolumeFilter>('All');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [isLoadingProgress, setIsLoadingProgress] = useState(true);

  useEffect(() => {
    const loadProgress = async (): Promise<void> => {
      const { data, error } = await supabase
        .from('exam_question_progress')
        .select('question_id, status');

      if (error) {
        setSyncMessage('Readiness marks could not be loaded. You can still browse the map.');
        setIsLoadingProgress(false);
        return;
      }

      const nextProgress: Record<string, ProgressStatus> = {};
      (data as ProgressRow[] | null)?.forEach((row: ProgressRow) => {
        nextProgress[row.question_id] = row.status;
      });
      setProgress(nextProgress);
      setIsLoadingProgress(false);
    };

    void loadProgress();
  }, []);

  const getQuestionStatus = (questionId: string): ProgressStatus => progress[questionId] ?? 'not_started';

  const filteredQuestions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return examQuestions.filter((question: ExamQuestion) => {
      const matchesSearch = normalizedSearch.length === 0
        || question.title.toLowerCase().includes(normalizedSearch)
        || question.id.toLowerCase().includes(normalizedSearch)
        || question.coverage.toLowerCase().includes(normalizedSearch);
      const matchesVolume = volume === 'All' || question.volume === volume;
      const matchesStatus = status === 'all' || (progress[question.id] ?? 'not_started') === status;
      return matchesSearch && matchesVolume && matchesStatus;
    });
  }, [search, volume, status, progress]);

  const selectedQuestion = examQuestions.find((question: ExamQuestion) => question.id === selectedId) ?? examQuestions[0];
  const readyCount = Object.values(progress).filter((value: ProgressStatus) => value === 'ready').length;
  const reviewingCount = Object.values(progress).filter((value: ProgressStatus) => value === 'reviewing').length;
  const completion = Math.round((readyCount / examQuestions.length) * 100);

  const handleStatusChange = async (questionId: string, nextStatus: ProgressStatus): Promise<void> => {
    const previousStatus = getQuestionStatus(questionId);
    setProgress((current: Record<string, ProgressStatus>) => ({ ...current, [questionId]: nextStatus }));
    setSyncMessage('');

    const { error } = await supabase.from('exam_question_progress').upsert({
      question_id: questionId,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setProgress((current: Record<string, ProgressStatus>) => ({ ...current, [questionId]: previousStatus }));
      setSyncMessage('This mark could not be saved. Please try again.');
    }
  };

  const handleSelectQuestion = (questionId: string): void => {
    setSelectedId(questionId);
    window.requestAnimationFrame(() => {
      document.getElementById('answer-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="min-h-screen bg-[#f5f6f3] text-[#17251f]">
      <header className="border-b border-[#dfe5df] bg-[#f8f9f6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 py-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173c32] text-[#e4c574] shadow-[0_8px_20px_rgba(23,60,50,0.16)]">
              <GraduationCap size={23} strokeWidth={1.8} />
            </div>
            <div>
              <p className="font-display text-[15px] font-semibold tracking-[-0.02em] text-[#173c32]">Qazaq Tarikh</p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#718078]">Exam preparation</p>
            </div>
          </div>
          <a
            href="/Kazakhstan_History_Exam_Map.pdf"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-2 rounded-full border border-[#d6dfd7] px-4 py-2 text-xs font-semibold text-[#4d5e55] transition hover:border-[#173c32] hover:bg-white sm:flex"
          >
            <BookOpen size={15} />
            Open source map
            <ArrowUpRight size={14} />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-12">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
          <div className="max-w-3xl">
            <div className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#b1883c]">
              <span className="h-px w-8 bg-[#b1883c]" />
              Your study map
            </div>
            <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-[-0.055em] text-[#173c32] sm:text-6xl">
              History of Kazakhstan,
              <span className="block text-[#b1883c]">one question at a time.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-7 text-[#637169] sm:text-base">
              A calm place to move through the full exam programme. Every question is mapped to the exact book and PDF pages from your guide.
            </p>
          </div>
          <div className="rounded-[26px] border border-[#dce5dd] bg-[#eef2ed] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#718078]">Overall readiness</p>
                <p className="mt-2 font-display text-4xl font-semibold tracking-[-0.05em] text-[#173c32]">{completion}%</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dfeadf] text-[#39704e]">
                <Check size={19} strokeWidth={2.5} />
              </div>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#d9e1d9]">
              <div className="h-full rounded-full bg-[#477c59] transition-all duration-500" style={{ width: `${completion}%` }} />
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-[#718078]">
              <span>{readyCount} ready</span>
              <span>{reviewingCount} reviewing</span>
              <span>{examQuestions.length} total</span>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-3 sm:grid-cols-3">
          <StatCard icon={<Library size={18} />} label="Questions mapped" value={examQuestions.length.toString()} detail="Across the programme" color="green" />
          <StatCard icon={<Clock3 size={18} />} label="In review" value={reviewingCount.toString().padStart(2, '0')} detail="Need another pass" color="gold" />
          <StatCard icon={<Flag size={18} />} label="Extra attention" value={examQuestions.filter((question: ExamQuestion) => question.flags.length > 0).length.toString()} detail="Flagged in your guide" color="slate" />
        </section>

        <section className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,0.98fr)_minmax(360px,0.82fr)]">
          <div>
            <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#718078]">Question bank</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <h2 className="font-display text-2xl font-semibold tracking-[-0.04em] text-[#173c32]">Your exam programme</h2>
                  <span className="text-sm text-[#9aa69d]">{filteredQuestions.length} shown</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((current: boolean) => !current)}
                className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d7e0d8] bg-white px-4 py-2.5 text-xs font-bold text-[#526158] transition hover:border-[#173c32] hover:text-[#173c32] sm:hidden"
              >
                <SlidersHorizontal size={15} />
                {showFilters ? 'Hide filters' : 'Show filters'}
              </button>
            </div>

            <div className={`${showFilters ? 'block' : 'hidden'} mb-5 space-y-3 sm:block`}>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#91a097]" size={17} />
                <input
                  type="search"
                  value={search}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
                  placeholder="Search by question, number, or topic"
                  className="h-12 w-full rounded-2xl border border-[#d7e0d8] bg-white pl-11 pr-4 text-sm text-[#173c32] outline-none transition placeholder:text-[#a3aea6] focus:border-[#769682] focus:ring-4 focus:ring-[#dce8df]"
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#8b9990] hover:bg-[#eef2ed] hover:text-[#173c32]}">
                    <X size={15} />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {volumeFilters.map((filter: VolumeFilter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setVolume(filter)}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${volume === filter ? 'bg-[#173c32] text-white shadow-sm' : 'border border-[#d7e0d8] bg-white text-[#68766d] hover:border-[#8da294] hover:text-[#173c32]'}`}
                  >
                    {filter === 'All' ? 'All volumes' : filter === 'External' ? 'Official sources' : volumeMeta[filter].label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#e2e8e2] pt-3">
                {statusFilters.map((filter: { id: StatusFilter; label: string }) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setStatus(filter.id)}
                    className={`text-xs font-semibold transition ${status === filter.id ? 'text-[#173c32]' : 'text-[#8b9990] hover:text-[#526158]'}`}
                  >
                    <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${filter.id === 'ready' ? 'bg-[#4f8a61]' : filter.id === 'reviewing' ? 'bg-[#7596ae]' : filter.id === 'not_started' ? 'bg-[#d19d45]' : 'bg-[#aab5ad]'}`} />
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {syncMessage && (
              <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#ead7ae] bg-[#fff8e8] px-4 py-3 text-sm text-[#765d29]">
                <Info size={17} className="mt-0.5 shrink-0" />
                <span>{syncMessage}</span>
              </div>
            )}

            <div className="space-y-3">
              {filteredQuestions.map((question: ExamQuestion) => (
                <QuestionRow
                  key={question.id}
                  question={question}
                  status={getQuestionStatus(question.id)}
                  selected={question.id === selectedQuestion.id}
                  onSelect={() => handleSelectQuestion(question.id)}
                />
              ))}
              {filteredQuestions.length === 0 && (
                <div className="rounded-3xl border border-dashed border-[#cdd8cf] bg-white px-6 py-14 text-center">
                  <Search className="mx-auto text-[#aab5ad]" size={24} />
                  <p className="mt-3 font-display text-lg font-semibold text-[#173c32]">No questions found</p>
                  <p className="mt-1 text-sm text-[#7c8980]">Try another search or reset the filters.</p>
                </div>
              )}
            </div>
          </div>

          <AnswerPanel
            question={selectedQuestion}
            status={getQuestionStatus(selectedQuestion.id)}
            onStatusChange={(nextStatus: ProgressStatus) => handleStatusChange(selectedQuestion.id, nextStatus)}
            isLoadingProgress={isLoadingProgress}
          />
        </section>

        <footer className="mt-16 flex flex-col gap-3 border-t border-[#dfe5df] pt-6 text-xs text-[#849188] sm:flex-row sm:items-center sm:justify-between">
          <p>Built around your Kazakhstan History exam map.</p>
          <p>Book answers will appear here when the source volumes are added.</p>
        </footer>
      </main>
    </div>
  );
}

type StatCardProps = {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  color: 'green' | 'gold' | 'slate';
};

function StatCard({ icon, label, value, detail, color }: StatCardProps) {
  const colorClasses = {
    green: 'bg-[#e4eee5] text-[#39704e]',
    gold: 'bg-[#f5ebd6] text-[#a1742d]',
    slate: 'bg-[#e8ecec] text-[#5e7774]',
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#dfe6df] bg-white p-4 shadow-[0_10px_30px_rgba(26,48,37,0.03)]">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colorClasses[color]}`}>{icon}</div>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-[0.13em] text-[#86938a]">{label}</p>
        <div className="mt-1 flex items-baseline gap-2">
          <p className="font-display text-xl font-semibold tracking-[-0.04em] text-[#173c32]">{value}</p>
          <p className="truncate text-xs text-[#99a49c]">{detail}</p>
        </div>
      </div>
    </div>
  );
}

type QuestionRowProps = {
  question: ExamQuestion;
  status: ProgressStatus;
  selected: boolean;
  onSelect: () => void;
};

function QuestionRow({ question, status, selected, onSelect }: QuestionRowProps) {
  const isExternal = question.volume === 'External';
  const statusColor = status === 'ready' ? 'bg-[#4f8a61]' : status === 'reviewing' ? 'bg-[#7596ae]' : 'bg-[#d19d45]';
  const volumeColor = isExternal ? 'text-[#657375] bg-[#e8ecec]' : question.volume === 'Vol 1' ? 'text-[#416b89] bg-[#e6eff4]' : question.volume === 'Vol 2' ? 'text-[#4e765d] bg-[#e7f0e7]' : question.volume === 'Vol 3' ? 'text-[#9b6b2c] bg-[#f5eddc]' : 'text-[#98615b] bg-[#f6e8e5]';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex w-full items-start gap-3 rounded-[22px] border p-4 text-left transition sm:gap-4 sm:p-5 ${selected ? 'border-[#91ac98] bg-[#f2f7f1] shadow-[0_10px_30px_rgba(38,79,59,0.08)]' : 'border-[#dfe6df] bg-white hover:-translate-y-0.5 hover:border-[#b9cbbd] hover:shadow-[0_10px_30px_rgba(38,79,59,0.06)]'}`}
    >
      <div className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${statusColor} ring-4 ring-white`} title={statusCopy[status].label} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-semibold text-[#ad8136]">Q{question.id}</span>
          <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${volumeColor}`}>
            {question.volume === 'External' ? 'Official source' : question.volume}
          </span>
          {question.flags.includes('added') && <span className="rounded-full bg-[#f7ead4] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#a16d25]">Added</span>}
          {question.flags.includes('sample') && <span className="rounded-full bg-[#e7eef0] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#58717a]">Sample</span>}
        </div>
        <p className="mt-2 text-sm font-medium leading-6 text-[#263b31] sm:text-[15px]">{question.title}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8b9990]">
          <span>Book pp. {question.bookPages}</span>
          <span className="hidden h-1 w-1 rounded-full bg-[#c5d0c7] sm:block" />
          <span>PDF pp. {question.pdfPages}</span>
        </div>
      </div>
      <ChevronRight className={`mt-1 shrink-0 transition ${selected ? 'text-[#477c59]' : 'text-[#b8c4ba] group-hover:translate-x-0.5 group-hover:text-[#477c59]'}`} size={18} />
    </button>
  );
}

type AnswerPanelProps = {
  question: ExamQuestion;
  status: ProgressStatus;
  onStatusChange: (status: ProgressStatus) => void;
  isLoadingProgress: boolean;
};

function AnswerPanel({ question, status, onStatusChange, isLoadingProgress }: AnswerPanelProps) {
  const isExternal = question.volume === 'External';

  return (
    <aside id="answer-panel" className="lg:sticky lg:top-6">
      <div className="overflow-hidden rounded-[28px] border border-[#dce5dd] bg-[#173c32] text-white shadow-[0_20px_50px_rgba(23,60,50,0.14)]">
        <div className="relative overflow-hidden px-6 pb-7 pt-6 sm:px-7 sm:pt-7">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-[#5f8b73]/30" />
          <div className="absolute -right-1 top-1 h-28 w-28 rounded-full border border-[#5f8b73]/20" />
          <div className="relative">
            <div className="flex items-center justify-between gap-4">
              <span className="rounded-full bg-[#dcb96b] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#173c32]">Question {question.id}</span>
              <span className="text-xs font-medium text-[#b3c9ba]">{isLoadingProgress ? 'Loading mark…' : statusCopy[status].label}</span>
            </div>
            <h2 className="mt-6 font-display text-2xl font-semibold leading-tight tracking-[-0.04em] sm:text-[28px]">{question.title}</h2>
          </div>
        </div>

        <div className="bg-[#f8faf7] px-6 pb-6 pt-6 text-[#173c32] sm:px-7 sm:pb-7">
          <div className="grid grid-cols-2 gap-3">
            <SourceFact label="Main source" value={isExternal ? 'Official text' : question.volume} />
            <SourceFact label="Book pages" value={question.bookPages} />
            <SourceFact label="PDF viewer" value={question.pdfPages} />
            <SourceFact label="Coverage" value="Mapped pages" />
          </div>

          <div className="mt-5 rounded-2xl border border-[#dfe8df] bg-white p-5">
            <div className="flex items-center gap-2 text-[#477c59]">
              <BookOpen size={17} />
              <p className="text-xs font-bold uppercase tracking-[0.14em]">Book answer</p>
            </div>
            <p className="mt-3 font-display text-lg font-semibold leading-7 text-[#234236]">Your source text will live here.</p>
            <p className="mt-2 text-sm leading-6 text-[#718078]">
              {isExternal
                ? 'This topic is marked as outside the four supplied volumes. Add the official source later and this section will hold the exact study text.'
                : 'The books are not uploaded yet. Once you send them, this space will be filled only with the passages from the mapped pages above — no outside information.'}
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#f3f6f1] px-3 py-2.5 text-xs leading-5 text-[#718078]">
              <Info size={15} className="mt-0.5 shrink-0 text-[#9aab9d]" />
              <span>{question.coverage}</span>
            </div>
          </div>

          {question.notes && (
            <div className="mt-4 rounded-2xl border border-[#eadfca] bg-[#fff9eb] p-4">
              <div className="flex items-center gap-2 text-[#a1742d]">
                <Flag size={15} />
                <p className="text-xs font-bold uppercase tracking-[0.14em]">Guide note</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-[#765d29]">{question.notes}</p>
            </div>
          )}

          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#849188]">Set readiness</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <ReadinessButton status="not_started" active={status === 'not_started'} onClick={() => onStatusChange('not_started')} />
              <ReadinessButton status="reviewing" active={status === 'reviewing'} onClick={() => onStatusChange('reviewing')} />
              <ReadinessButton status="ready" active={status === 'ready'} onClick={() => onStatusChange('ready')} />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

type SourceFactProps = { label: string; value: string };

function SourceFact({ label, value }: SourceFactProps) {
  return (
    <div className="rounded-2xl bg-[#eef3ed] px-3 py-3.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8b9990]">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-[#2d4a3b]">{value}</p>
    </div>
  );
}

type ReadinessButtonProps = { status: ProgressStatus; active: boolean; onClick: () => void };

function ReadinessButton({ status, active, onClick }: ReadinessButtonProps) {
  const icon = status === 'ready' ? <Check size={15} /> : status === 'reviewing' ? <Clock3 size={15} /> : <Circle size={15} />;
  const activeClasses = status === 'ready' ? 'border-[#5f966b] bg-[#e7f2e7] text-[#39704e]' : status === 'reviewing' ? 'border-[#8ba8bc] bg-[#eaf1f4] text-[#537286]' : 'border-[#d7ae64] bg-[#fff5df] text-[#986a27]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${active ? activeClasses : 'border-[#dfe7df] bg-white text-[#86938a] hover:border-[#afbeb2] hover:text-[#526158]'}`}
    >
      {icon}
      <span className="hidden sm:inline">{statusCopy[status].shortLabel}</span>
      <span className="sm:hidden">{status === 'not_started' ? 'Start' : status === 'reviewing' ? 'Review' : 'Ready'}</span>
    </button>
  );
}

export default App;
