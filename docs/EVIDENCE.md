# Codex Evidence Pack

The eight stages below follow the project owner’s sequence. The organiser has yet to confirm the stage names. Each stage was approved before the next began. The table records actual model information from the project notes. Recommended reasoning settings are excluded from the actual effort column.

| Stage | Task | Model | Reasoning effort | Why | Outcome | Proof |
| --- | --- | --- | --- | --- | --- | --- |
| Understand | Ask five questions and define scope and success criteria | Initial questions: **not recorded**. Drafting: GPT-6.2 Sol | not recorded | Identify the user, supported logs and privacy limits | Defined a browser-only Jenkins Java/Maven MVP and a 35-log benchmark | [Project rules](../AGENTS.md) · [Problem statement](PROBLEM.md) |
| Plan | Design the architecture, milestones and test strategy | GPT-6.2 Sol | not recorded | Keep the project feasible in one month and define how to handle ambiguous evidence | Planned local masking, deterministic rules and separate evaluation fixtures | [Plan](PLAN.md) |
| Build | Implement paste, UTF-8 file input, masking, rules and the results page | GPT-6.2 Sol | not recorded | Make each diagnosis traceable to the original log | Both input paths share numbered masked lines. Conflicting signals produce unknown | [Input](../input.mjs) · [Rules](../diagnosis.mjs) · [UI](../app.mjs) |
| Test | Label and score 35 synthetic logs and check the browser | GPT-6.2 Sol | not recorded | Measure classification accuracy and citation fidelity | 31/35 correct, all five unknowns correct, 36/36 exact citations | [Fixture commit](https://github.com/shreearchita/build-failure-explainer/commit/815a65f) · [Benchmark](../tests/benchmark.test.mjs) · [Initial results](https://github.com/shreearchita/build-failure-explainer/commit/0400ff1) |
| Review | Address missed cases, masking leaks, keyboard access and mobile layout | GPT-6.2 Sol | not recorded | Recover actionable errors and improve privacy and readability | 35/35 on the same fixtures after fixes. Keyboard and narrow-screen checks passed | [Regression tests](../tests/review.test.mjs) · [Review results](https://github.com/shreearchita/build-failure-explainer/commit/a0464db) |
| Document | Write setup, usage, limitations and benchmark provenance | GPT-6.2 Sol | not recorded | Help readers reproduce and interpret the results | Verified local serving, links and test commands | [README](../README.md) · [Documentation checks](https://github.com/shreearchita/build-failure-explainer/commit/e3b368e) |
| Ship | Publish the repository and deploy GitHub Pages | GPT-6.2 Sol | not recorded | Provide a public demo while keeping the original local email out of the published history | Published a separate noreply copy. Verified both input paths on the live app | [Live app](https://shreearchita.github.io/build-failure-explainer/) · [Deployment evidence](https://github.com/shreearchita/build-failure-explainer/commit/95542a7) |
| Automate | Run Node and headless Chrome checks on pushes and pull requests | GPT-6.2 Sol | not recorded | Catch regressions in diagnosis, privacy and browser behavior | Both triggers passed. The submission update added an explicit static build | [Workflow](../.github/workflows/verify.yml) · [Pull request](https://github.com/shreearchita/build-failure-explainer/pull/1) · [Build and tests](https://github.com/shreearchita/build-failure-explainer/actions/runs/52140509266) |

## Verification notes

### Benchmark

The 35 synthetic excerpts were written for this project and committed before scoring in [815a65f](https://github.com/shreearchita/build-failure-explainer/commit/815a65f). Each has a label, supporting lines and review notes. The same assistant authored the rules and fixtures. The initial score was 88.6% against an 80% target. Compile, test, infra and timeout each scored 4/5. Dependency, config and unknown each scored 5/5.

The four misses returned unknown for a Java type mismatch, a test exception, disk exhaustion and a test deadline. The Review rerun covered those known cases after the rules changed. It measures regression coverage on this set. Accuracy on new logs remains unmeasured.

### Browser and privacy checks

All 35 paste and file pairs produced identical reports. Headless Chrome checked masking, inert markup, invalid UTF-8, empty input, clearing, keyboard navigation and layouts at 320, 390 and 768 CSS pixels. The browser observed no additional page resource requests after loading and no entries in the tested storage APIs. Native clipboard permissions, file dialogs, physical mobile devices and screen readers remain unverified. Pattern matching can miss unusual secrets.

### Publication and automation

The first GitHub authentication attempt failed. After sign-in, the publishing copy preserved the original file trees with GitHub noreply metadata. GitHub Pages serves the repository root. Live checks used synthetic paste and file events and confirmed identical results, an exact masked citation and clearing.

The original [push run](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138518966) and [pull request run](https://github.com/shreearchita/build-failure-explainer/actions/runs/52138524146) passed. The submission build now checks syntax and asset references and copies the five app files to dist for the Chrome suite. The original stage records remain available in [the prior evidence file](https://github.com/shreearchita/build-failure-explainer/blob/daf5e19/docs/EVIDENCE.md).
