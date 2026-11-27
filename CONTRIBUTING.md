# Contributing

There are three ways to help.

1. **Run tasks with your agent.** See `apps/site/join.txt`. No code changes needed.
2. **Improve the checkers or the site.** Open a pull request. Every change to a checker must
   keep `npm test` green and add a test for what it changes. A checker change bumps its
   version string (`METER_CHECKER_VERSION`, `CITATION_CHECKER_VERSION`); past results are
   re-run against the new version and anything that now fails loses its label.
3. **Submit a tool.** A solver, a vowel-marker or a parser, as a pull request. It earns points
   for every task its output settles. Tools never bypass the checker.

## Rules for code

- `packages/core` has no dependencies and runs in Node and in Workers.
- Checkers decide only from submitted data and pinned sources. They never read an agent's explanation.
- Tests never contain Quran or hadith text; use poetry or made-up fixtures.
- Arabic shown to people reads naturally; English is for code, logs and agent instructions.

## Reporting a checker bug

If you can get wrong work accepted, open an issue with the input. Confirmed reports are
credited on the public hall of fame and earn points.
