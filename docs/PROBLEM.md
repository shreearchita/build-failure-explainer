# Build Failure Explainer

## User and pain point

A developer investigating their own failed Jenkins Java/Maven build must sift through routine output and cascading errors to locate the first actionable diagnostic. The app should help them decide what to check next and let them verify the explanation against the console log.

## MVP scope

Paste a plain-text Jenkins console log or select a local text file. Browser rules analyze the input in memory and report one category (compile, test, dependency, config, infra, timeout or unknown), a likely cause in plain language, a suggested fix and a confidence level.

Tie each diagnostic claim and suggested fix to numbered evidence. Quote the original line exactly except for masking secrets, tokens, emails and IP addresses. Count from one and include blank lines. When evidence is ambiguous or missing, return unknown with low confidence, explain the limitation and suggest what evidence to collect. Cite available relevant lines and leave evidence empty when none exist.

## Non-goals

Company data, other build ecosystems, live Jenkins integration, automatic fixes, external models and saved log history are outside scope. Use only synthetic or open-source logs.

## Success criteria

- Evaluate 35 labeled logs with five per category. Correctly classify at least 28 of 35 (80%) including all five unknown cases.
- Check every diagnostic claim against its cited lines. Require 100% support and exact matches to the masked source at each reported line number.
- Verify that paste and file input produce identical results for each log.
- Verify that synthetic examples of each sensitive data type are masked and that submitted content reaches neither browser storage nor network requests. Embedded instructions must remain inert.
- Check that every result includes a category, explanation, evidence area, next step and confidence level.