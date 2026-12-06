# Contributing to Integrated Wellth Solutions

## Before opening a PR

Run the full local gate before pushing:

```bash
npm run typecheck
npm run lint
npm test
npm run audit
npm run build
```

All of them should pass before a pull request can be reviewed.

## Rules

- Never commit secrets, `.env` files, Firebase service-account keys, or third-party credentials.
- No third-party scripts or tracking may load before the visitor accepts optional consent.
- Keep Firestore/Storage security rules deny-by-default; the Security Audit workflow enforces key patterns.
- Use `npm ci`, not `npm install`, in CI.

## Commits

Use descriptive conventional-ish messages, e.g. `fix(ci): ...`, `chore(deps): ...`.
