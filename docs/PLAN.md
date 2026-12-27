# Build Failure Explainer plan

## Architecture

Serve a static page with HTML, CSS and vanilla JavaScript modules. Use a free static host such as GitHub Pages. Keep the analysis independent of the page so the same rules can run in browser tests and a local Node.js test runner.

1. **Input** — Accept pasted text or a local UTF-8 file. Route both through one function. Show a clear error for unreadable files. Clear the previous result when input changes.
2. **Masking** — Split on CRLF, LF or CR and number every line from one, including blanks. Mask credentials, tokens, email addresses and IPv4 and IPv6 addresses before displaying or analyzing text. Preserve line boundaries even for multiline secrets. Keep raw input transient and retain only masked lines for analysis. Disable form history and spellcheck. Use no analytics, persistent storage or log uploads.
3. **Diagnosis** — Match specific Jenkins and Maven diagnostics against masked lines. Collect candidate causes with their supporting line numbers. Prefer a specific diagnostic over a downstream summary. If independent causes compete and the log cannot distinguish them, return unknown.
4. **Presentation** — Use fixed explanations and suggested checks tied to the matching rule. Resolve citations directly from the masked lines without trimming. Render all log excerpts as plain text. Show category, cause, confidence, evidence and next step together.

## Rule boundaries

| Category | Evidence to look for | Suggested check |
| --- | --- | --- |
| Compile | Java compiler reports an unresolved symbol | Inspect the named symbol and imports |
| Test | Surefire reports a named assertion failure | Compare expected and actual values |
| Dependency | Maven cannot resolve a named artifact | Check coordinates and repository availability |
| Config | Maven identifies a malformed POM | Inspect the reported XML location |
| Infra | Jenkins reports a lost agent connection | Check agent availability |
| Timeout | Jenkins explicitly cancels a step on timeout | Check elapsed time and the configured limit |
| Unknown | Generic failure, missing context or conflicting diagnostics | Collect the failed stage and surrounding output |

Use high confidence for an explicit, unambiguous diagnostic and medium for corroborating clues that support a category but leave details open. Use low for unknown. These labels describe evidence strength. A bare BUILD FAILURE or exit code alone supports only unknown. Cite the available lines explaining uncertainty and leave evidence empty for empty input.

## One-month milestones

Each stage requires approval of the previous stage. The weeks are estimates.

- **Week 1 — Build** the shared input and masking path, then the rules and results page. Commit each working slice separately. Use synthetic development examples.
- **Week 2 — Test** with a separate labeled benchmark and browser checks. Record failures and rerun after corrections.
- **Week 3 — Review** incorrect classifications, privacy behavior, keyboard navigation and readability on narrow screens. **Document** setup, usage, limitations, fixture provenance and measured results after Review approval.
- **Week 4 — Ship** the static site after approval and verify both input paths on the deployed page. **Automate** the local checks in GitHub Actions after Ship approval.

## Test strategy

Use the built-in Node.js test runner for masking, diagnosis and citation checks. Exercise the page in a browser with both input methods. Keep development examples separate from the benchmark.

- Prepare 35 synthetic or open-source cases, five per category. Record origin, expected category, supporting lines and acceptable explanations before scoring. Include noisy output, cascading errors and ambiguous failures. Keep benchmark cases out of rule development.
- Score each log once. Require at least 28 correct classifications and all five unknowns correct. Report counts by category and document any rule changes between runs.
- Compare each cited line with an independently prepared masked reference at the original line number. Check blank lines, indentation, repeated text and mixed line endings. Manually verify every claim and suggested check against its evidence. Require 100% citation accuracy and support.
- Compare all result fields for paste and file input on every case. Check empty input, unreadable files and replacement of a previous result.
- Use synthetic sensitive values in diagnostic lines and multiline blocks. Check masking before rule evaluation and in the output. Inspect browser network and storage activity during submission. Verify that embedded commands, instructions and markup remain inert.