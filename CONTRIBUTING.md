# Contributing

Thanks for helping! The most useful contributions are bug reports with a real answer that renders wrong, and new fixtures.

## Report a rendering problem

Open an issue with:

1. The Markdown you rendered (paste the text, or a minimal example).
2. What you expected, and which side the text should be on.
3. Your options (`dir`, `detect`, `breaks`, `images`) and whether you used `render` or `renderTerminal`.

## Add a fixture

A fixture is one JSON file in `fixtures/cases` (see `fixtures/README.md` for the schema). Include the Markdown and the expected direction of each block. Run `npm test` before opening a pull request.

## Develop

```bash
npm ci
npm test              # fixtures and unit tests
npm run test:big      # large inputs and streaming
npm run test:browser  # Chromium check (npx playwright install chromium once)
```

Please keep the public API stable: `render`, `renderTerminal` and their options. New behaviour goes behind an option, with the default unchanged.

## Pull requests

- One change per pull request, with a short description of what and why.
- Tests for behaviour changes.
- No generated files or lockfile changes unless the dependency changed.
