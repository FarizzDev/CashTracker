# Cash Tracker — PM / Orchestration Plan

Owner: Muse (PM + orchestrator). Workers: OpenCode sessions on bansos/bansos2/bansos3/fm1.
Source tasks: `docs/pm/tasks.csv` (41 tasks, FEAT-00..04).

## Status audit (2026-12-13, after Wave 1)
- Done: FEAT-00-T01..T09. Wave 1 (3 parallel OpenCode lanes, merged + verified
  by Muse) added T05+T06 (AppBar, EmptyState, BottomSheet, ConfirmDialog,
  MonthPicker, DatePicker, DateGroupHeader), T07+T08 (SQLite module, migration
  runner, migration 001 + 10-category seed), T09 (date/id utils).
  193 tests pass, build + lint green.
- Not started: routing/tab shell (T10), onboarding/settings (T11), all feature
  screens. Next decision: push Wave 1 to GitHub (APK rebuild) or start Wave 2.

## Batching rule (system-prompt injection economics)
Bansos injects ~6.8k tokens into EVERY request; an OpenCode session makes many
requests and resends growing context each turn. Therefore:
- Never 1 task per session (overhead + context re-reads dominate).
- Never a whole feature per session (context bloat, failure blast radius).
- Batch 2-3 related tasks per session, same files/domain, one brief,
  acceptance = full test+build+lint green inside the session.

## Parallelism rules
- Max 2 heavy lanes at once (VM ~1.8 GiB MemAvailable; each OpenCode+vitest
  lane peaks ~300-600 MB). A 3rd light lane (pure logic, no test watch) is OK.
- Each lane runs in an isolated copy of the repo (no node_modules/android/dist;
  node_modules symlinked) so lanes never fight over files. Muse merges diffs,
  re-runs full verification, then pushes (GitHub connector, user approval).
- Different provider/model per lane to spread admission queues:
  bansos=Fable (hardest), bansos2=Opus, bansos3=Opus/Fable, fm1=Haiku (small/fast only,
  weighted quota). GPT models on bansos are queue-saturated at peak; avoid.
- Shared-file conflicts (package.json, src/shared/ui/index.ts, ComponentsPage)
  are resolved by Muse at merge time; briefs tell workers to keep exports minimal.

## Waves
### Wave 1 (ready now, deps satisfied)
- Lane A (bansos/Fable): FEAT-00-T05 + T06 — AppBar, EmptyState, BottomSheet,
  ConfirmDialog, MonthPicker, DatePicker, DateGroupHeader. Files: src/shared/ui.
- Lane B (bansos2/Opus): FEAT-00-T07 + T08 — SQLite module, migration runner,
  migration 001 + seed + entity types. Files: src/shared/db, package.json deps.
- Lane C (bansos3/Opus): FEAT-00-T09 completion — date/id utils + tests.
  Files: src/shared/lib. (BarChart FEAT-04-T02 can join a later wave.)

### Wave 2 (after Wave 1 merges)
- Lane A: FEAT-00-T10 + T11 — routing, tab shell, onboarding, settings.
- Lane B: FEAT-01-T01 + T02 + FEAT-02-T01 — transaction/category repos + summary.
- Lane C: FEAT-04-T02 BarChart + FEAT-03-T01/T02 budget repo/status logic.

### Wave 3
- Screens: FEAT-01-T03..T05, FEAT-02-T02/T03, FEAT-03-T03/T04, FEAT-04-T01/T03.
### Wave 4
- Forms/flows: FEAT-01-T06..T09, FEAT-02-T04, FEAT-03-T05/T06, FEAT-04-T04/T05.
### Wave 5 (release)
- FEAT-00-T12, T13, T14, T16. T15 is human-only (Play Console).

## Definition of done per lane
Worker reports: tasks completed, files changed, test/build/lint output.
Muse independently re-runs tests+build+lint after merge; only then push + APK build.
