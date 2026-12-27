# Project evidence

The organiser has yet to officially confirm the eight stages. The user supplied the working sequence Understand, Plan, Build, Test, Review, Document, Ship, Automate.

## Understand

- Task — Asked five scope questions, captured the answers and drafted project guidance and success criteria.
- Model — GPT-6.2 Sol for drafting. The earlier questioning turn used an unverified model.
- Reasoning effort — Actual setting unverified. GPT-6 with medium effort was recommended for Understand.
- Why — Clarify the target developer, supported logs, privacy boundaries and measurable acceptance criteria before implementation.
- Outcome — Created AGENTS.md first and documented the agreed browser-only Java/Maven scope and benchmark. Awaiting user approval.
## Plan

- Task — Drafted architecture, milestones and test strategy after user approval of Understand.
- Model — GPT-6.2 Sol.
- Reasoning effort — Medium recommended. Actual setting unverified.
- Why — Define how to handle ambiguous diagnostics and verify privacy and citation accuracy within one month.
- Outcome — Drafted docs/PLAN.md for approval. Implementation and benchmark runs are pending.

## Build

- Task — Implemented shared paste and UTF-8 file input, masking and a numbered preview after Plan approval.
- Model — GPT-6.2 Sol.
- Reasoning effort — High recommended. Actual setting unverified.
- Why — Keep raw input transient and preserve line references for later diagnosis.
- Outcome — Node syntax and synthetic checks passed for input parity, mixed line endings, blank lines, masking examples, invalid UTF-8, clearing and stale file reads. Control checks used simulated DOM events. Browser verification and the benchmark remain pending. Pattern matching cannot identify arbitrary unlabeled secrets. Build remains open for diagnosis and results.

### Build continuation

- Task — Added Jenkins and Maven classification rules and a results view with numbered citations, exact masked excerpts and a collapsible full log.
- Model — GPT-6.2 Sol.
- Reasoning effort — High recommended for Build. Actual setting unverified.
- Why — Help developers verify the cause and suggested fix against the original diagnostic. Competing categories return unknown with evidence from each category.
- Outcome — Node checks passed for synthetic examples of all seven categories, input parity, masked citations, competing diagnostics, summary precedence, empty input and a final success status. Headless Chrome with synthetic paste and file events confirmed matching reports, exact whitespace, masking, inert markup, citations and clearing. The 35-log benchmark and full browser checks remain pending. Rules cover recognized diagnostics only. Build awaits approval.

## Test

- Task — After Build approval, wrote and labeled 35 synthetic Jenkins Java/Maven excerpts, scored the app and checked the browser UI.
- Model — GPT-6.2 Sol.
- Reasoning effort — High recommended. Actual setting unverified.
- Why — Measure classification accuracy, verify that every diagnostic claim has supporting evidence and check privacy and input parity.
- Outcome — The benchmark met the agreed thresholds. Test awaits approval.

### Benchmark

The fixtures in tests/fixtures.mjs were written for this project and committed before scoring in 04b9f99. Each includes a category, supporting line numbers and review notes. The same assistant authored the rules and fixtures, so the score describes this synthetic set. No rules were changed during Test.

Run node --test tests/benchmark.test.mjs with Node 26.15.0. Set AUDIT=1 to print each explanation, suggested fix and excerpt for review. The initial run and repeat produced the same score.

| Category | Correct | Total |
| --- | ---: | ---: |
| Compile | 4 | 5 |
| Test | 4 | 5 |
| Dependency | 5 | 5 |
| Config | 5 | 5 |
| Infra | 4 | 5 |
| Timeout | 4 | 5 |
| Unknown | 5 | 5 |
| **Overall** | **31** | **35** |

Accuracy was 88.6% against the 80% target. All five expected unknowns returned unknown. Four logs with specific diagnostics also returned unknown.

- C4 — Java type mismatch.
- T5 — Surefire reported one error and zero assertion failures.
- I5 — Disk space exhausted.
- L5 — Test deadline exceeded.

All 36 returned excerpts matched the independently prepared masked source at their reported line numbers. All 31 correct classifications cited the preselected supporting lines. I reviewed all 35 reports against the excerpts. The cited lines supported the displayed claims and suggested checks. For the four misses, the cited summaries supported only the limited statement that the build status gives no specific cause. The app missed the actionable line in each case.

### Browser checks

Run node tests/browser.mjs with CHROME_BIN set to the Chrome executable. Headless Chrome 159.0.8154.113 ran against a loopback server with a temporary profile. The first runner captured an unfinished file read. After switching to an explicit completion signal, two runs passed.

All 35 synthetic paste and file event pairs produced identical reports. Each report included the required fields and exact masked evidence. Checks covered credentials, tokens, email, IPv4, IPv6, inert markup, invalid UTF-8, empty input, replacement and clearing. The Node checks also covered multiline private keys. The browser observed no additional page resource requests after loading and no entries in local or session storage, cookies, IndexedDB or Cache Storage at the end of the run.

The browser checks used synthetic DOM events. Native clipboard permissions, the operating system file picker and other browsers remain unverified. The masking samples cannot establish coverage of arbitrary secrets.

## Review

- Task — After Test approval, reviewed the four missed diagnoses, masking, keyboard navigation and narrow layouts. Added regression checks and reran the benchmark and Chrome suite.
- Model — GPT-6.2 Sol.
- Reasoning effort — High recommended. Actual setting unverified.
- Why — Recover actionable diagnostics while preserving uncertainty for unsupported cases, prevent exposed credentials and make evidence easier to read and navigate.
- Outcome — Review checks passed. Awaiting approval.

### Diagnosis and masking

The original 31/35 Test result stands. After inspecting the misses, added rules for incompatible Java types (C4), nonzero test errors with zero failures (T5), exhausted disk space (I5) and Java TimeoutException (L5). T5 uses medium confidence because the count does not establish the underlying exception. Reviewed the four revised explanations and suggested checks against the cited lines.

The rerun on the same fixtures scored 35/35, including all five unknowns. All 36 excerpts matched the masked reference and all 35 reports cited the preselected lines. This measures regression coverage after the fixes. It is not an independent accuracy estimate.

Reproduced leaks in command flags, values containing punctuation, multiline quoted and indented values, XML credentials and curl user credentials. Added masking and tests for these formats. Multiline replacements preserve line numbers. Pattern matching can still miss unlabeled secrets or unusual formats and can hide adjacent text in unquoted values.

### Keyboard and layout

Added a visible focus outline and made the full log a named, keyboard-focusable scroll region. At 320 CSS pixels the evidence text previously had only 177 pixels of width. The layout now stacks line numbers above excerpts on narrow screens.

Ran node --test tests/benchmark.test.mjs tests/review.test.mjs with AUDIT=1. All five tests passed. Ran node tests/browser.mjs with CHROME_BIN set to Chrome 159.0.8154.113. All 35 paste/file pairs and privacy checks passed. Chrome keyboard events verified forward and reverse Tab navigation, visible focus, Enter to expand, End to scroll and Space to clear. Widths of 320, 390 and 768 CSS pixels passed the layout checks with a long unbroken diagnostic and no horizontal page overflow. These were headless checks. Physical mobile devices, screen readers and native clipboard and file dialogs remain unverified.

## Document

- Task — After Review approval, wrote README.md with local setup, a synthetic example, usage, limitations, fixture provenance, benchmark results and test commands.
- Model — GPT-6.2 Sol.
- Reasoning effort — Medium recommended. Actual setting unverified.
- Why — Help readers reproduce the checks and distinguish the initial score from the rerun on known cases.
- Outcome — Verified README file links and served the page, stylesheet and three JavaScript modules over loopback with Python 3.12.3. All five assets returned HTTP 200 with the expected content types. Reran all five Node tests and the headless Chrome checks successfully. The rerun remained 35/35 with 36 exact citations. Document awaits approval.

## Ship

- Task — After Document approval, checked publication readiness and attempted GitHub authentication for shreearchita/build-failure-explainer.
- Model — GPT-6.2 Sol.
- Reasoning effort — High recommended. Actual setting unverified.
- Why — Verify repository access and avoid exposing the local commit email before public publication.
- Outcome — GitHub returned HTTP 401 for the saved credential and Git rejected authentication. Device sign-in did not return a code during the checks. The local history uses an email not listed on the public profile. Publication, Pages deployment and live input checks are pending.

### Ship completion

- Task — Published the [public repository](https://github.com/shreearchita/build-failure-explainer) and enabled [GitHub Pages](https://shreearchita.github.io/build-failure-explainer/) from the root of main after GitHub sign-in and user approval of Git Credential Manager.
- Model — GPT-6.2 Sol. High reasoning effort recommended. Actual setting unverified.
- Why — Preserve local history while keeping the private commit email out of the public copy and verify the deployed app.
- Outcome — Recreated all 21 existing commits in a separate publishing copy using GitHub noreply author and committer addresses. Verified identical file trees for each commit before pushing. GitHub Pages built fe6fb16. All five served app files returned HTTP 200 and matched the publishing copy after newline normalization.
- Live checks — Headless Chrome loaded the public URL and exercised both input paths with a synthetic clipboard event and a UTF-8 File selection event. Both produced the same high-confidence compile report, cited exact masked line 3 including whitespace, and hid the dummy token. Clear removed the report. Native clipboard permissions and the system file dialog were outside these checks.

## Automate

- Task — After Ship approval, added [GitHub Actions checks](../.github/workflows/verify.yml) for pushes and pull requests.
- Model — GPT-6.2 Sol.
- Reasoning effort — Medium recommended. Actual setting unverified.
- Why — Catch regressions in classification, masking, citations and browser behavior before changes reach the live site.
- Outcome — The workflow uses Ubuntu 24.04, Node 26.15.0 and the runner's installed Chrome. It pins the checkout and Node setup actions to commit hashes, grants read-only repository access and runs the existing Node and headless Chrome suites.
- Verification — Both test steps succeeded in the [branch push](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138518966) and [pull request](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138524146) runs. Pushed the verified commit 2a67a93 to main, which merged [PR 1](https://github.com/shreearchita/build-failure-explainer/pull/1). The [main push](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138618608) also passed both steps.
