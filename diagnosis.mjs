// Match diagnostics only. Evidence always comes from the original masked lines.
const rules = [
  {
    category: 'compile',
    pattern: /^(?:\[ERROR\]\s+|.*\.java:\d+:\s*error:\s*)(?:.*\.java:\[\d+,\d+\]\s*)?cannot find symbol\b/i,
    cause: 'The Java compiler could not resolve a symbol.',
    fix: 'Check the spelling, declaration and imports at the reported source location.'
  },
  {
    category: 'compile',
    pattern: /^(?:\[ERROR\]\s+|.*\.java:\d+:\s*error:\s*)(?:.*\.java:\[\d+,\d+\]\s*)?package \S+ does not exist\b/i,
    cause: 'The Java compiler could not find a package.',
    fix: 'Check the package name and whether its library is on the compile classpath.'
  },
  {
    category: 'compile',
    pattern: /^(?:\[ERROR\]\s+.*\.java:\[\d+,\d+\]\s*|.*\.java:\d+:\s*error:\s*)incompatible types\b/i,
    cause: 'The Java compiler found incompatible types.',
    fix: 'Compare the expected type with the value being assigned or passed at the reported location.'
  },
  {
    category: 'compile',
    pattern: /^(?:\[ERROR\]\s+.*\.java:\[\d+,\d+\]\s*|(?:\[ERROR\]\s+)?\S+\.java:\d+:\s*error:\s*)(?:'[;(){}\[\],]' expected|illegal start of (?:expression|type)|reached end of file while parsing|unclosed (?:string|character) literal|not a statement)\b/i,
    cause: 'The Java compiler found a syntax error.',
    fix: 'Check the reported line and the preceding statement for missing punctuation, unmatched brackets or unterminated literals.'
  },
  {
    category: 'compile',
    pattern: /^\[ERROR\]\s+(?:COMPILATION ERROR|.*maven-compiler-plugin:\S+.*\bCompilation failure)\b/i,
    cause: 'Maven reported a compilation failure. The specific compiler error is unclear.',
    fix: 'Find the first compiler diagnostic with a source file and line number.',
    confidence: 'medium'
  },
  {
    category: 'test',
    pattern: /^(?:\[ERROR\]\s+)?(?:[\w.$#()\[\]-]+\s+.*?<<< FAILURE!|(?:org\.opentest4j\.AssertionFailedError|java\.lang\.AssertionError|org\.junit\.ComparisonFailure):\s*.*\bexpected\b.*\b(?:actual|but was)\b)/i,
    cause: 'A test reported a failure.',
    fix: 'Inspect the failed test and compare its expected and actual results.'
  },
  {
    category: 'test',
    pattern: /^\[ERROR\]\s+Tests run:\s*\d+,\s*Failures:\s*0,\s*Errors:\s*[1-9]\d*\b/i,
    cause: 'The test run reported errors without assertion failures.',
    fix: 'Inspect the test error stack trace and check the test setup and runtime dependencies.',
    confidence: 'medium'
  },
  {
    category: 'test',
    pattern: /^\[ERROR\]\s+(?:Tests run:\s*\d+,\s*Failures:\s*[1-9]\d*|.*maven-surefire-plugin:\S+.*\bThere are test failures\b)/i,
    cause: 'Maven reported failing tests. The specific failure is unclear.',
    fix: 'Open the Surefire report and find the first failing test.',
    confidence: 'medium'
  },
  {
    category: 'dependency',
    pattern: /^\[ERROR\]\s+.*\b(?:Could not find artifact|Could not transfer artifact|Failed to read artifact descriptor for)\s+\S+:\S+/i,
    cause: 'Maven could not retrieve an artifact or its descriptor.',
    fix: 'Check the artifact coordinates and whether the configured repository can serve them.'
  },
  {
    category: 'dependency',
    pattern: /^\[ERROR\]\s+.*\bCould not resolve dependencies for project\b/i,
    cause: 'Maven could not resolve the project dependencies.',
    fix: 'Find the first unresolved artifact and check its version and repository.',
    confidence: 'medium'
  },
  {
    category: 'config',
    pattern: /^\[ERROR\]\s+.*\b(?:Non-parseable POM|Malformed POM|Non-parseable settings)\b/i,
    cause: 'Maven could not parse a configuration file.',
    fix: 'Inspect the XML near the reported location for mismatched tags or invalid nesting.'
  },
  {
    category: 'config',
    pattern: /^\[ERROR\]\s+(?:.*\b(?:is missing|must be defined)\b.*(?:@ line|pom\.xml)|['"](?:dependencies|build|project)\.[^'"]+['"] is missing\b)/i,
    cause: 'Maven reported a missing project setting.',
    fix: 'Check the named field in the POM and any inherited configuration.'
  },
  {
    category: 'infra',
    pattern: /^(?:\[ERROR\]\s+|ERROR:\s*)?(?:Caused by:\s*|Exception in thread "[^"]+"\s+)?java\.lang\.OutOfMemoryError\b/,
    cause: 'The JVM could not allocate the memory it needed.',
    fix: 'Check which JVM failed, its memory limits and peak usage. Use the error detail to distinguish heap, metaspace and native memory pressure.'
  },
  {
    category: 'infra',
    pattern: /^(?:\[ERROR\]\s+|ERROR:\s*)?(?:java\.(?:io\.IOException|nio\.file\.FileSystemException):\s*.*)?No space left on device\b/i,
    cause: 'The build ran out of storage space.',
    fix: 'Check available disk space and quotas on the build worker before retrying.'
  },
  {
    category: 'infra',
    pattern: /^(?:ERROR:\s*)?(?:Cannot contact \S+|Agent \S+ (?:was|is|has been) (?:removed|disconnected|offline)|(?:Lost connection to|Connection was broken with) \S+|hudson\.remoting\.ChannelClosedException\b)/i,
    cause: 'Jenkins reported a problem communicating with a build agent.',
    fix: 'Check the agent status and connection logs around the reported failure.'
  },
  {
    category: 'timeout',
    pattern: /^(?:\[ERROR\]\s+|Caused by:\s*)?java\.util\.concurrent\.TimeoutException\b/i,
    cause: 'A Java operation exceeded its time limit.',
    fix: 'Inspect the timed operation and compare its runtime with the configured deadline.'
  },
  {
    category: 'timeout',
    pattern: /^(?:ERROR:\s*)?(?:Cancelling nested steps due to timeout|Timeout has been exceeded|Build timed out \(after |Timeout exceeded for (?:step|stage|build)\b)/i,
    cause: 'Jenkins reported that a time limit expired.',
    fix: 'Compare the elapsed time with the configured timeout and inspect the slow step.'
  }
];

function unknown(cause, evidence) {
  return {
    category: 'unknown',
    confidence: 'low',
    cause,
    fix: 'Collect the failed stage output, including the first error and surrounding lines.',
    evidence
  };
}

export function diagnose(lines) {
  const matches = new Map();
  let summary;
  let success;
  let retry;
  let recovered;
  const stageMatches = new Set();
  let first;
  for (const line of lines) {
    const text = line.text.trim().replace(/^(?:\[\d{2}:\d{2}:\d{2}(?:\.\d+)?\]\s*)+/, '');
    if (!text) continue;
    first ??= line;
    if (/^\++\s+(?:echo|printf)\b/.test(text)) continue;
    if (/^\[Pipeline\]\s+(?:stage|parallel)\b/i.test(text)) {
      retry = undefined;
      stageMatches.clear();
    }
    if (/^\[Pipeline\]\s+retry\s*$/i.test(text)) retry = line;
    if (retry && /^(?:\[INFO\]\s+)?BUILD SUCCESS\s*$/i.test(text)) {
      for (const category of stageMatches) matches.delete(category);
      stageMatches.clear();
      recovered = [retry, line];
      retry = undefined;
    }
    if (/^(?:\[INFO\]\s+)?BUILD FAILURE\b|^Finished: (?:FAILURE|ABORTED)|^ERROR: script returned exit code \d+/i.test(text)) {
      summary = line;
    }
    if (/^Finished: SUCCESS\b/i.test(text)) success = line;
    for (const rule of rules) {
      if (!rule.pattern.test(text)) continue;
      const previous = matches.get(rule.category);
      if (!previous || (previous.confidence === 'medium' && !rule.confidence)) {
        stageMatches.add(rule.category);
        matches.set(rule.category, {
          category: rule.category,
          cause: rule.cause,
          fix: rule.fix,
          confidence: rule.confidence ?? 'high',
          evidence: [line]
        });
      }
    }
  }

  const candidates = [...matches.values()];
  if (success && (!summary || success.number > summary.number)) {
    return unknown('The final Jenkins status reports success.', [success]);
  }
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) {
    const evidence = candidates.map(candidate => candidate.evidence[0]);
    return unknown('The log contains competing failure signals. The primary cause is unclear.', evidence);
  }
  if (recovered && summary && summary.number > recovered[1].number) {
    return unknown('Maven reported success after a retry. The later failure has no specific diagnostic.',
      [...recovered, summary]);
  }
  if (summary) return unknown('The build status gives no specific cause.', [summary]);
  if (first) return unknown('No specific failure matched the available rules.', [first]);
  return unknown('The log contains no diagnostic text.', []);
}