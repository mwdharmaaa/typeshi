# Typeshi Verification Evidence

Project-local sealed verification evidence for Typeshi. Every scoped package contains reviewed screenshots, a Markdown report, a rendered PDF, revision history, and a hash-bound manifest seal.

## Current status

- Verified packages: 13
- Minimum score: 100/100
- Open gaps: 0

## Packages

| Scope | Package | Status | Score |
| :--- | :--- | :--- | :--- |
| task-001 | `tasks/task-001-build-typeshi-desktop-app-from-the-typealong-typin/audit-001` | verified | 100/100 |
| task-002 | `tasks/task-002-add-opencode-go-provider-and-configure-deepseek-v4/audit-001` | verified | 100/100 |
| task-005 | `tasks/task-005-allow-mistakes-in-practice-mode-with-blinking-red-caret/audit-001` | verified | 100/100 |
| task-007 | `tasks/task-007-add-editable-code-editor-and-large-resizable-ai-reference-pane/audit-001` | verified | 100/100 |
| task-008 | `tasks/task-008-make-practice-mode-exit-explicit-and-support-escape/audit-001` | verified | 100/100 |
| task-009 | `tasks/task-009-add-active-file-run-flow-with-output-panel/audit-001` | verified | 100/100 |
| task-010 | `tasks/task-010-add-local-html-preview-to-the-run-flow/audit-001` | verified | 100/100 |
| task-011 | `tasks/task-011-add-workspace-aware-agent-context-and-project-runn/audit-001` | verified | 100/100 |
| task-012 | `tasks/task-012-preview-css-through-linked-html-and-detect-nested-/audit-001` | verified | 100/100 |
| task-013 | `tasks/task-013-add-agent-prompt-editing-and-image-and-file-attach/audit-001` | verified | 100/100 |
| task-014 | `tasks/task-014-allow-agent-to-output-and-save-multiple-complete-f/audit-001` | verified | 100/100 |
| task-015 | `tasks/task-015-apply-sibling-css-when-preview-html-links-a-missin/audit-001` | verified | 100/100 |
| task-016 | `tasks/task-016-add-discussion-mode-to-the-agent-chat/audit-001` | verified | 100/100 |

## Reproduce the evidence

```bash
./test.sh
node <skill-dir>/scripts/audit-verification-packages.mjs .
```

The audit must report `ok: true` with zero issues before this evidence is treated as verified.
