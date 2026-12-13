# Cash Tracker — PM / Orchestration Plan

Owner: Muse (PM + orchestrator). Workers: OpenCode sessions on bansos/bansos2/bansos3/fm1.
Source tasks: `docs/pm/tasks.csv` (41 tasks, FEAT-00..04).

## Status audit (2026-12-14, after Wave 3)
- Done: 26/41 tasks. Wave 1: FEAT-00-T01..T09 (DS components, SQLite +
  migration 001 + seed, date/id utils), 193 tests. Wave 2: FEAT-00-T10/T11
  (routing, tab shell, onboarding, settings), FEAT-01-T01/T02 +
  FEAT-02-T01 (transaction/category repos), FEAT-03-T01/T02 + FEAT-04-T02
  (budget repo/status, BarChart), 281 tests; pushed to GitHub (de894e0).
- Wave 3 (2026-12-14, overnight): screens FEAT-01-T03..T05 (TransactionItem/
  List/groupByDate, Beranda, Daftar Transaksi with ?month=/?category=),
  FEAT-02-T02/T03 (Kelola Kategori, form sheet, IconPicker), FEAT-03-T03/T04
  (BudgetProgress, Daftar Anggaran), FEAT-04-T01/T03 (chart queries,
  Ringkasan). PM glue added first so lanes share one pattern: getAppDb()
  singleton (src/shared/db/app-db.ts), useAsyncData hook, formatRupiah.
  Screens take optional `deps` prop for tests, default from getAppDb().
  Lane A first session (bansos/Fable) stalled in admission queue; killed and
  relaunched on bansos/kimi-k3.1-pro, which finished fast. Merged + verified
  locally: 354 tests, build + lint green. NOT pushed yet (needs user approval).
- Known placeholders until Wave 4: transaction form (FAB/item tap go to
  /transaksi/baru, edit via ?id=), '+ Atur anggaran' button disabled,
  Beranda budget-alert slot is a code comment only, archive category has no
  confirm dialog yet.
- Next: push Wave 3 (APK rebuild) on user approval, then Wave 4 forms/flows.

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

### Wave 3 (done 2026-12-14)
- Lane A (bansos/Kimi after Fable queue stall): FEAT-01-T03..T05.
- Lane B (bansos2/Opus): FEAT-02-T02/T03. Lane C (bansos3/Fable):
  FEAT-03-T03/T04 + FEAT-04-T01/T03.
### Wave 4
- Forms/flows: FEAT-01-T06..T09, FEAT-02-T04, FEAT-03-T05/T06, FEAT-04-T04/T05.
- Contracts already in place: edit transaction = /transaksi/baru?id=<id>;
  Beranda alert slot comment marks FEAT-03-T06 insertion point;
  chartQueries percent/delta/previousMonthKey ready for FEAT-04-T04;
  formatDate helper lives in features/transactions (move to shared/lib if
  another feature needs Indonesian date labels).
### Wave 5 (release)
- FEAT-00-T12, T13, T14, T16. T15 is human-only (Play Console).

## Definition of done per lane
Worker reports: tasks completed, files changed, test/build/lint output.
Muse independently re-runs tests+build+lint after merge; only then push + APK build.
