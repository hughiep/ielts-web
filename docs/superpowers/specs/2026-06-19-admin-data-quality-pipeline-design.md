# IELTS Content Admin Pipeline - Design Spec

## Overview

This design adds an internal admin pipeline for preparing scanned/OCR-derived IELTS content before it is published into the public reading app. The goal is to keep raw source artifacts, editable canonical data, validation output, and published snapshots separate so OCR noise can be reviewed and corrected safely.

The first target is Reading, but the model must also support Listening later without changing the core workflow.

---

## 1. Goals

- Keep raw OCR/PDF source files immutable for audit and reprocessing.
- Let a superadmin review and edit extracted content through a schema-based editor.
- Publish only book-level immutable snapshots.
- Surface quality warnings without blocking publish unless schema or required fields are invalid.
- Preserve version history and a minimal audit trail for every publish.

## 2. Non-Goals

- No public authoring or crowdsourced editing.
- No per-question collaborative workflow.
- No automatic OCR correction beyond normalization and validation.
- No separate admin deployment.

---

## 3. Architecture

```ascii
Raw PDF/OCR/scan files
        │
        ▼
Import job + provenance capture
        │
        ├── raw_sources (immutable uploads)
        ├── draft_books (editable canonical document)
        └── validation_runs (warnings/errors)
                 │
                 ▼
Internal admin UI (/admin)
  - book list
  - schema editor
  - validation panel
  - version timeline
  - publish dialog
                 │
                 ▼
Publish book
        │
        ├── book_versions (immutable snapshots)
        ├── published_books pointer (current live version)
        └── audit_log (append-only)
                 │
                 ▼
Public app reads published snapshot only
```

### Design principles

- Keep raw source separate from canonical data.
- Treat published content as read-only snapshots.
- Make the draft editor the only place where human correction happens.
- Keep validation deterministic and reproducible.

---

## 4. User Roles

### superadmin

- Can import sources.
- Can edit draft content.
- Can run validation.
- Can publish or unpublish by creating a new version.
- Can view audit history and version diffs.

### everyone else

- No access to `/admin` routes or admin APIs.

---

## 5. Data Model

The admin pipeline uses book-level records with a generic `module_type` so Reading and Listening can share the same structure later.

### raw_sources

Stores original inputs.

| Column | Type | Notes |
| --- | --- | --- |
| id | TEXT | UUID, PK |
| module_type | TEXT | `reading` or `listening` |
| book_key | TEXT | e.g. `Cambridge-IELTS-1` |
| source_type | TEXT | `pdf`, `ocr_json`, `manual_import` |
| file_name | TEXT | Original file name |
| file_path | TEXT | Stored path or object key |
| checksum | TEXT | Deduplication and audit |
| created_at | TEXT | ISO timestamp |
| created_by | TEXT | admin user id |

### draft_books

Stores the editable canonical document for one book.

| Column | Type | Notes |
| --- | --- | --- |
| id | TEXT | UUID, PK |
| module_type | TEXT | `reading` or `listening` |
| book_key | TEXT | Unique per module |
| data_json | TEXT | Schema-valid editable document |
| status | TEXT | `draft`, `ready`, `published` |
| current_validation_id | TEXT | Latest validation run |
| updated_at | TEXT | ISO timestamp |
| updated_by | TEXT | admin user id |

### validation_runs

One row per validation pass.

| Column | Type | Notes |
| --- | --- | --- |
| id | TEXT | UUID, PK |
| draft_book_id | TEXT | FK to draft_books |
| result | TEXT | `pass`, `warning`, `error` |
| summary_json | TEXT | Counts of errors/warnings |
| detail_json | TEXT | Per-field findings |
| created_at | TEXT | ISO timestamp |
| created_by | TEXT | admin user id |

### book_versions

Immutable published snapshots.

| Column | Type | Notes |
| --- | --- | --- |
| id | TEXT | UUID, PK |
| draft_book_id | TEXT | Source draft book |
| version_number | INTEGER | Monotonic per book |
| published_json | TEXT | Frozen canonical snapshot |
| published_at | TEXT | ISO timestamp |
| published_by | TEXT | admin user id |
| notes | TEXT | Optional publish note |

### published_books

Pointer to the current live version.

| Column | Type | Notes |
| --- | --- | --- |
| module_type | TEXT | PK part |
| book_key | TEXT | PK part |
| book_version_id | TEXT | FK to book_versions |
| updated_at | TEXT | ISO timestamp |

### audit_log

Append-only log for admin actions.

| Column | Type | Notes |
| --- | --- | --- |
| id | TEXT | UUID, PK |
| actor_user_id | TEXT | superadmin id |
| action | TEXT | `import`, `edit`, `validate`, `publish`, `revert` |
| entity_type | TEXT | `draft_book`, `book_version`, `raw_source` |
| entity_id | TEXT | Related id |
| payload_json | TEXT | Optional action details |
| created_at | TEXT | ISO timestamp |

---

## 6. Admin Workflow

### 6.1 Import

1. Superadmin uploads raw OCR/PDF-derived content.
2. System stores the raw file in `raw_sources`.
3. A draft book is created or updated with a normalized canonical JSON document.
4. Validation runs immediately and stores warnings/errors.

### 6.2 Edit

1. Superadmin opens `/admin/books/[bookKey]`.
2. The schema editor loads the draft document.
3. Editor sections reflect the full content model:
   - book metadata
   - tests
   - passages
   - question sections
   - items/statements/options/headings
   - answers and notes
4. Each save updates the draft document and writes an audit record.
5. Validation can be rerun at any time.

### 6.3 Validate

Validation has two levels:

- **Blocking errors**: missing required fields or schema violations.
- **Warnings**: suspicious but publishable content.

Warnings are shown in the UI but do not prevent publish.

### 6.4 Publish

1. Superadmin opens the publish dialog.
2. The system checks schema validity and required fields only.
3. If valid, a new immutable `book_versions` row is created.
4. The `published_books` pointer moves to that new version.
5. An audit entry is written.

Each publish must create a new snapshot even if only one field changed.

### 6.5 Rollback

Rollback is implemented as publishing a previous immutable version again, not by mutating an old snapshot.

---

## 7. Validation Rules

### Blocking checks

- Book/test/passage/question schema matches the canonical model.
- Required fields are present.
- Question section ranges exist and are parseable.
- Question numbers are unique within a section.
- Required answer fields exist for the section type.

### Warning checks

- instruction text appears to contain OCR noise or duplicated passage text.
- item text is empty where a question type normally expects content.
- answer strings contain multiple alternatives or unusual formatting.
- question ranges do not line up with inferred item numbering.
- repeated or missing question numbers are detected.

Warnings should be visible in the editor and version timeline, but they must not block a publish in MVP.

---

## 8. Admin UI

### Pages

- `/admin` - book list and import entry point
- `/admin/books/[bookKey]` - schema editor and validation summary
- `/admin/books/[bookKey]/versions` - version timeline and diff viewer
- `/admin/books/[bookKey]/raw/[sourceId]` - raw source viewer

### Editor layout

- Left: navigation tree for tests/passages/sections.
- Center: schema form for the selected node.
- Right: validation warnings and source references.
- Top bar: save draft, rerun validation, publish, view versions.

### Editor behavior

- Forms are generated from schema, not freeform JSON.
- Nested collections use add/remove/reorder controls.
- Field-level validation runs on blur and on save.
- Invalid required fields block publish.

---

## 9. APIs

All admin endpoints require `requireSuperAdmin()`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/books` | List importable/editable books |
| POST | `/api/admin/imports` | Create a raw source import |
| GET | `/api/admin/books/[bookKey]` | Load draft book |
| PUT | `/api/admin/books/[bookKey]` | Save draft book |
| POST | `/api/admin/books/[bookKey]/validate` | Run validation |
| GET | `/api/admin/books/[bookKey]/versions` | List versions |
| POST | `/api/admin/books/[bookKey]/publish` | Publish a new snapshot |
| GET | `/api/admin/raw-sources/[id]` | Inspect raw source |

Public readers keep using published snapshots only; they never read draft content.

---

## 10. Public App Integration

- The reading app resolves content from `published_books`.
- Test pages render from immutable published JSON only.
- If a book is not published, the public app treats it as unavailable.
- The admin workflow can support Listening later without changing the reader contract.

---

## 11. Error Handling

- Unauthorized admin access redirects to login or returns 403 for APIs.
- Validation failures return structured errors and keep the draft unchanged.
- Publish attempts with blocking schema errors are rejected.
- A failed publish must not modify the current published pointer.
- Raw imports are never deleted automatically.

---

## 12. Testing

- Unit test validation rules on representative noisy OCR cases.
- Test version creation and rollback semantics.
- Test that publish rejects invalid schema but allows warning-only drafts.
- Test that public readers consume only published snapshots.
- Test superadmin access gating for admin routes.

---

## 13. Success Criteria

- Superadmin can import a noisy OCR book, correct it in the schema editor, and publish a clean immutable snapshot.
- Validation catches obvious OCR noise without blocking normal publish flow.
- Every publish is auditable and reversible via version history.
- The public app never reads draft or raw source content.
