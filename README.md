# Build Failure Explainer

[Open the live app](https://shreearchita.github.io/build-failure-explainer/)

A failed Jenkins build can bury the first actionable error under routine output and follow-on failures. Paste a Jenkins Java/Maven console log or choose a local text file. The app identifies a likely failure, suggests what to check and cites the exact masked lines behind each conclusion.

**Use only synthetic or open-source logs. Never submit company data.** The app processes logs in browser memory without sending them to a server or model. Pattern-based masking can miss sensitive values.

![Build Failure Explainer showing the compile diagnosis and exact line 3 from the synthetic log below](docs/demo.png)

## Run locally

The app uses static HTML, CSS and JavaScript modules. You can run it directly without installing packages or compiling code. With Python 3 installed, run this command from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Use `python3` if that is your Python 3 command. Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a browser. Serving the files over HTTP lets the browser load the modules. Stop the server with Ctrl+C.

## Try a failure

1. Copy the synthetic log below. Select **Paste from clipboard** or press Ctrl+V (Command+V on macOS) on the page. You can also save the text as a UTF-8 file and choose it using the file input.
2. Check the category, confidence, likely cause and suggested fix against **Evidence**. Expand **Full masked log** to see the surrounding output. Line numbers start at 1 and include blank lines.
3. Select **Clear** to remove the report. A new paste or file replaces the previous result.

```text
[INFO] Compiling sources

[ERROR] /src/Cart.java:[27,4] cannot find symbol
[INFO] BUILD FAILURE
```

The result should be **compile** with **high** confidence. Line 3 identifies an unresolved symbol. Check the declaration, spelling and imports at the reported source location.

## How to interpret results

The rules cover `compile`, `test`, `dependency`, `config`, `infra` and `timeout`. A generic failure summary, conflicting signals or an unfamiliar diagnostic can produce `unknown`. In that case, collect the failed stage output around the first error.

Confidence describes the evidence. **High** means a specific diagnostic matched. **Medium** means the category is clear but the underlying cause needs investigation. **Low** accompanies `unknown`. The labels express evidence strength without estimating a probability.

The app ignores shell traces that echo or print diagnostics. When a Jenkins retry is followed by Maven success, a later unexplained failure returns `unknown` with the retry, success and failure lines. A new diagnostic after the retry can still identify the cause.

## Limitations

- Rules target plain-text Jenkins Java/Maven output. They can miss unfamiliar formats or mistake incidental messages for failures. Verify the cited lines before acting.
- Masking covers common credentials, including XML password elements with attributes, tokens, email addresses and IP addresses such as IPv6 immediately after host:. It can miss unlabeled or unusual secrets and hide adjacent text. Check the source before sharing it.
- The app reads the full log into memory. Large files may slow the browser. Jenkins access, report storage and automatic fixes are outside the app’s scope.
- Browser checks used headless Chrome with synthetic input events. Native clipboard permissions, file dialogs, physical mobile devices and screen readers remain unverified.

## Benchmark and fixture provenance

[The 35 fixtures](tests/fixtures.mjs) are synthetic excerpts written for this project, five per category including `unknown`. Each has a label, expected evidence lines and review notes. They were committed before scoring in [815a65f](https://github.com/shreearchita/build-failure-explainer/commit/815a65f). The same assistant wrote the rules and fixtures, so these results describe this set only.

| Run | Correct | Unknown cases correct | Exact masked citations |
| --- | ---: | ---: | ---: |
| Initial Test | 31/35 (88.6%) | 5/5 | 36/36 |
| Review rerun | 35/35 (100%) | 5/5 | 36/36 |

The initial run exceeded the 80% target. It missed a Java type mismatch, a test exception, disk exhaustion and a test deadline. Review added rules for those cases and reused the same fixtures. The second score measures regression coverage on the known cases. See the [evidence record](docs/EVIDENCE.md) for the breakdown and checks.

A separate review of 19 new synthetic logs exposed two masking gaps and two misleading diagnoses. The fixes passed regression tests and local Chrome checks for both input paths. Five unfamiliar diagnostics still returned `unknown`. Codex used **gpt-6.2-sol** with **medium** reasoning effort for the review and fixes, as recorded in the [evidence pack](docs/EVIDENCE.md#masking-and-diagnosis-follow-up).

## Reproduce the checks

Run from the repository root with Node.js. The checks were verified with Node 26.15.0 and Chrome 159.0.8154.113. No npm dependencies are needed. The build checks module syntax and local references, then copies five static files into dist. GitHub Pages serves the same files from the repository root.

```sh
node scripts/build.mjs
node --test tests/benchmark.test.mjs tests/review.test.mjs
node tests/browser.mjs
```

Set `APP_DIR=dist` to run the browser checks against the built files as [GitHub Actions](.github/workflows/verify.yml) does. Set `AUDIT=1` to print the benchmark explanations and excerpts. The browser runner uses a temporary Chrome profile and its own loopback server. If Chrome is unavailable as `chrome` on your PATH, set `CHROME_BIN` to the executable path. Here is a PowerShell example.

```powershell
$env:CHROME_BIN = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node tests/browser.mjs
```

The browser checks compare paste and file results for every fixture and exercise masking, keyboard navigation and narrow layouts.