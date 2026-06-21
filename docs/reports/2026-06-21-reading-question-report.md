# Reading Question Handling Report

Date: 2026-06-21

## Scope

Audit of the current IELTS reading question system in `modules/reading`, focusing on:

- exact question types supported by the data model
- how each type is currently rendered and scored
- strengths, weaknesses, and improvement opportunities

## Supported Question Types

The type system defines 12 question types in `modules/reading/types.ts`:

- `SUMMARY_COMPLETION`
- `TABLE_COMPLETION`
- `SENTENCE_COMPLETION`
- `FLOW_CHART`
- `MULTIPLE_CHOICE`
- `MATCHING`
- `HEADING_MATCH`
- `YNTNG`
- `TFNG`
- `DIAGRAM_LABEL`
- `CLASSIFICATION`
- `SHORT_ANSWER`

In the current sample data (`Cambridge-IELTS-1.json`), 10 of those types appear. `SENTENCE_COMPLETION` and `TFNG` are defined but not present in the current dataset.

## Current Handling

The UI reduces the 12 types into 5 renderer families in `QuestionRenderer.tsx`:

- `TextQuestion`
  - `SUMMARY_COMPLETION`
  - `TABLE_COMPLETION`
  - `SENTENCE_COMPLETION`
  - `FLOW_CHART`
  - `SHORT_ANSWER`
- `DiagramQuestion`
  - `DIAGRAM_LABEL`
- `StatementQuestion`
  - `YNTNG`
  - `TFNG`
- `ChoiceQuestion`
  - `MULTIPLE_CHOICE`
- `MatchingQuestion`
  - `MATCHING`
  - `HEADING_MATCH`
  - `CLASSIFICATION`

Answer capture is centralized in `TestClient.tsx` as `Record<number, string>`. Scoring is separated in `scoring.ts` and matches answers by normalized text, with support for `//` alternatives and slash-based variants.

## Data Coverage

Current dataset size:

- 34 sections
- 158 questions total

Section distribution:

- `SUMMARY_COMPLETION`: 3 sections / 17 questions
- `MATCHING`: 5 sections / 28 questions
- `YNTNG`: 5 sections / 26 questions
- `MULTIPLE_CHOICE`: 8 sections / 21 questions
- `TABLE_COMPLETION`: 2 sections / 10 questions
- `FLOW_CHART`: 1 section / 7 questions
- `DIAGRAM_LABEL`: 3 sections / 12 questions
- `HEADING_MATCH`: 4 sections / 24 questions
- `CLASSIFICATION`: 2 sections / 9 questions
- `SHORT_ANSWER`: 1 section / 4 questions

## Strengths

- Renderer routing is clear and easy to extend.
- Shared section chrome keeps the exam UI visually consistent.
- Scoring is isolated from presentation and is easy to test.
- The current implementation already supports mixed question structures such as `items`, `statements`, `options`, `headings`, and `section.answers`.

## Weaknesses

- `DIAGRAM_LABEL` depends on diagram assets, but `TestClient` does not currently pass `passage.diagrams` into `QuestionRenderer`, so fallback rendering can be incomplete.
- `TABLE_COMPLETION` and `FLOW_CHART` are still rendered like plain text-completion lists, not as layout-specific question types.
- `MATCHING`, `HEADING_MATCH`, and `CLASSIFICATION` all use the same select-based UI, which is functional but not very close to real IELTS presentation.
- `MULTIPLE_CHOICE` assumes single-answer selection per item; there is no explicit support for multi-select questions.
- Review mode shows correctness, but it does not reuse richer type-specific rendering.

## Improvement Priority

1. Fix diagram rendering flow so `DIAGRAM_LABEL` always receives the correct image source.
2. Add dedicated layouts for `TABLE_COMPLETION` and `FLOW_CHART`.
3. Refine matching-style questions with type-specific UX, especially `HEADING_MATCH`.
4. Add explicit support for multi-answer multiple choice if future data requires it.
5. Reuse the question renderers in review mode for more faithful answer review.

## Bottom Line

The current system is solid as a functional exam runner, but it is still more of a generic question engine than a type-accurate IELTS renderer. The best near-term win is diagram handling, followed by format-specific rendering for table and flow-chart questions.
