/*
# Create exam question progress storage

1. New Tables
- `exam_question_progress` stores the readiness color selected for each exam question.
- `question_id` (text, primary key) is the stable question label such as `A1` or `20`.
- `status` (text, not null) is one of `not_started`, `reviewing`, or `ready`.
- `updated_at` (timestamptz, not null) records the latest readiness change.

2. Security
- Row level security is enabled.
- This no-sign-in study planner intentionally permits anonymous and authenticated users to read and update the shared progress board.
- CRUD policies are separate and scoped to the public study planner roles.
- The Data API grants only the CRUD operations used by the frontend.

3. Important notes
- Question content remains in the app until the source books are provided.
- The table stores progress only, so adding or replacing book content will not remove readiness marks.
*/

CREATE TABLE IF NOT EXISTS public.exam_question_progress (
  question_id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'reviewing', 'ready')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.exam_question_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_question_progress TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read exam progress" ON public.exam_question_progress;
CREATE POLICY "Public can read exam progress"
ON public.exam_question_progress FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can create exam progress" ON public.exam_question_progress;
CREATE POLICY "Public can create exam progress"
ON public.exam_question_progress FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update exam progress" ON public.exam_question_progress;
CREATE POLICY "Public can update exam progress"
ON public.exam_question_progress FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete exam progress" ON public.exam_question_progress;
CREATE POLICY "Public can delete exam progress"
ON public.exam_question_progress FOR DELETE
TO anon, authenticated
USING (true);