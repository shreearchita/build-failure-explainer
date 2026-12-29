# Codex Evidence Pack

The eight stages below follow the project owner’s sequence. The organiser has yet to confirm the stage names. Each stage was approved before the next began. Model and effort come from the `model` and `effort` fields in local Codex `turn_context` records matched to the corresponding user requests. Line references identify these records in the project session JSONL. Raw logs remain local.

| Stage | Task | Model | Reasoning effort | Why | Outcome | Proof |
| --- | --- | --- | --- | --- | --- | --- |
| Understand | Ask five questions and define scope and success criteria | Questions: gpt-6.3-astra. Drafting: gpt-6.2-sol | Questions: low. Drafting: medium | Identify the user, supported logs and privacy limits | Defined a browser-only Jenkins Java/Maven MVP and a 35-log benchmark | [Project rules](../AGENTS.md) · [Problem statement](PROBLEM.md) · Session lines 9, 57 |
| Plan | Design the architecture, milestones and test strategy | gpt-6.2-sol | medium | Keep the project feasible in one month and define how to handle ambiguous evidence | Planned local masking, deterministic rules and separate evaluation fixtures | [Plan](PLAN.md) · Session lines 87 |
| Build | Implement paste, UTF-8 file input, masking, rules and the results page | gpt-6.2-sol | medium (input and masking), high (rules and UI) | Make each diagnosis traceable to the original log | Both input paths share numbered masked lines. Conflicting signals produce unknown | [Input](../input.mjs) · [Rules](../diagnosis.mjs) · [UI](../app.mjs) · Session lines 113, 164 |
| Test | Label and score 35 synthetic logs and check the browser | gpt-6.2-sol | high | Measure classification accuracy and citation fidelity | 31/35 correct, all five unknowns correct, 36/36 exact citations | [Fixture commit](https://github.com/shreearchita/build-failure-explainer/commit/815a65f) · [Benchmark](../tests/benchmark.test.mjs) · [Initial results](https://github.com/shreearchita/build-failure-explainer/commit/0400ff1) · Session lines 233 |
| Review | Address missed cases, masking leaks, keyboard access and mobile layout | gpt-6.2-sol | high | Recover actionable errors and improve privacy and readability | 35/35 on the same fixtures after fixes. Keyboard and narrow-screen checks passed | [Regression tests](../tests/review.test.mjs) · [Review results](https://github.com/shreearchita/build-failure-explainer/commit/a0464db) · Session lines 323 |
| Document | Write setup, usage, limitations and benchmark provenance | gpt-6.2-sol | medium | Help readers reproduce and interpret the results | Verified local serving, links and test commands | [README](../README.md) · [Documentation checks](https://github.com/shreearchita/build-failure-explainer/commit/e3b368e) · Session lines 451 |
| Ship | Publish the repository and deploy GitHub Pages | gpt-6.2-sol | high | Provide a public demo while keeping the original local email out of the published history | Published a separate noreply copy. Verified both input paths on the live app | [Live app](https://shreearchita.github.io/build-failure-explainer/) · [Deployment evidence](https://github.com/shreearchita/build-failure-explainer/commit/95542a7) · Session lines 494, 652 |
| Automate | Run Node and headless Chrome checks on pushes and pull requests | gpt-6.2-sol | high | Catch regressions in diagnosis, privacy and browser behavior | Both triggers passed. The submission update added an explicit static build | [Workflow](../.github/workflows/verify.yml) · [Pull request](https://github.com/shreearchita/build-failure-explainer/pull/1) · [Build and tests](https://github.com/shreearchita/build-failure-explainer/actions/runs/52140509266) · Session lines 970 |

## Verification notes

### Benchmark

The 35 synthetic excerpts were written for this project and committed before scoring in [815a65f](https://github.com/shreearchita/build-failure-explainer/commit/815a65f). Each has a label, supporting lines and review notes. The same assistant authored the rules and fixtures. The initial score was 88.6% against an 80% target. Compile, test, infra and timeout each scored 4/5. Dependency, config and unknown each scored 5/5.

The four misses returned unknown for a Java type mismatch, a test exception, disk exhaustion and a test deadline. The Review rerun covered those known cases after the rules changed. It measures regression coverage on this set. Accuracy on new logs remains unmeasured.

### Browser and privacy checks

All 35 paste and file pairs produced identical reports. Headless Chrome checked masking, inert markup, invalid UTF-8, empty input, clearing, keyboard navigation and layouts at 320, 390 and 768 CSS pixels. The browser observed no additional page resource requests after loading and no entries in the tested storage APIs. Native clipboard permissions, file dialogs, physical mobile devices and screen readers remain unverified. Pattern matching can miss unusual secrets.

### Publication and automation

The first GitHub authentication attempt failed. After sign-in, the publishing copy preserved the original file trees with GitHub noreply metadata. GitHub Pages serves the repository root. Live checks used synthetic paste and file events and confirmed identical results, an exact masked citation and clearing.

The original [push run](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138518966) and [pull request run](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138524146) passed. The submission build now checks syntax and asset references and copies the five app files to dist for the Chrome suite. The original stage records remain available in [the prior evidence file](https://github.com/shreearchita/build-failure-explainer/blob/daf5e19/docs/EVIDENCE.md).

## Follow-up fix

The local Codex `turn_context` at line 1290 records **gpt-6.2-sol** with **medium** reasoning effort for this fix. Added rules for Java syntax errors (compile) and `java.lang.OutOfMemoryError` (infra) to [diagnosis.mjs](../diagnosis.mjs). Added separate [regression tests](../tests/review.test.mjs) for compiler diagnostics, JVM memory errors and incidental mentions. The original benchmark fixtures and scoring were unchanged.

The static build, all eight Node tests and the headless Chrome suite passed. The benchmark rerun remained 35/35 with 36 exact citations. The initial 31/35 result stands.

### Deployment and live verification

For commit [a3b56d9](https://github.com/shreearchita/build-failure-explainer/commit/a3b56d9), [GitHub Actions](https://github.com/shreearchita/build-failure-explainer/actions/runs/52141882437) passed the static build, benchmark, regression tests and headless Chrome checks. The [GitHub Pages run](https://github.com/shreearchita/build-failure-explainer/actions/runs/52141880578) successfully deployed the same commit.

On the [live app](https://shreearchita.github.io/build-failure-explainer/), headless Chrome used synthetic paste and file-selection events. Both paths produced identical reports with high confidence and cited the exact diagnostic on line 3. These checks were separate from the benchmark.

- `[ERROR] /src/Cart.java:[12,8] ';' expected` → `compile`. The Java compiler found a syntax error.
- `java.lang.OutOfMemoryError: Java heap space` → `infra`. The JVM could not allocate the memory it needed.

## Masking and diagnosis follow-up

The local Codex session recorded **gpt-6.2-sol** with **medium** reasoning effort for the review and approved changes. The project JSONL records at lines 1461 and 1505 contain the respective `turn_context` settings. The corresponding requests follow on lines 1462 and 1506.

I checked 19 new synthetic Jenkins logs outside the benchmark. Paste and file input agreed on all 19. Two cases exposed values in the full preview and two produced misleading high-confidence diagnoses. The following changes addressed those findings.

- `1d88269` masks XML credentials with attributes and IPv6 addresses immediately after `host:`. Regression checks cover multiline elements, self-closing tags, adjacent text and exact masked citations.
- `bcc4ade` ignores shell traces that print diagnostics and handles a successful Maven retry before an unexplained failure. The report cites the retry, success and later failure. Tests cover failed retries, separate stages and later diagnostics.

The same 19 logs were checked again. Local headless Chrome confirmed both input paths hid the two exposed values and returned `unknown` for the two misleading diagnoses. Five unfamiliar diagnostics still returned `unknown`. The original fixtures and scores remain unchanged. See the [regression tests](../tests/review.test.mjs).

### PR #2 merge and live verification

[PR #2](https://github.com/shreearchita/build-failure-explainer/pull/2) merged into main as [0a09b71](https://github.com/shreearchita/build-failure-explainer/commit/0a09b71c8119262a8498ae5c05bdab3806368079). [GitHub Actions](https://github.com/shreearchita/build-failure-explainer/actions/runs/52556985512) passed the static build, benchmark, regression tests and headless Chrome checks. [GitHub Pages](https://github.com/shreearchita/build-failure-explainer/actions/runs/52556982931) deployed the same commit successfully.

I retested all four fixes on the [live app](https://shreearchita.github.io/build-failure-explainer/) in headless Chrome using synthetic paste and UTF-8 file-selection events. Both paths passed every case and produced identical reports with exact citations.

- XML password with an attribute — Both previews showed `[REDACTED]` on line 2. The password was absent from the report.
- IPv6 immediately after `host:` — Both previews showed `host:[REDACTED]` on line 2. The address was absent from the report.
- Shell command echoing a compiler error — Both paths returned `unknown` with low confidence and cited `Finished: FAILURE` on line 3.
- Dependency error followed by a successful retry and an unexplained failure — Both paths returned `unknown` with low confidence and cited `[Pipeline] retry` on line 3, `[INFO] BUILD SUCCESS` on line 4 and `Finished: FAILURE` on line 6.

These live checks were separate from the original benchmark.
