# Security policy

## Supported versions

The latest release on npm is supported.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private vulnerability report (Security tab → Report a vulnerability) on this repository. You will get a reply within a week.

## Scope

The library escapes raw HTML and removes control characters and hidden Unicode from terminal output. Image URLs are loaded by the browser unless `images: false` is set, so set it for untrusted model output.
