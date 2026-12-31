# Out of Balance: conventions

This repository is public: no private hosts, addresses or infrastructure details.

- TypeScript, functional style: no mutation, no `forEach`, small functions.
- `src/engine/` is pure; randomness comes from a seed; money is whole pence.
- `npm run check` before every commit. Conventional Commits with a scope.
- Explanations go in `docs/site/`, code comments stay short.
- The company is Pennypost, invented. Evoke a British post office; never use a real firm's name, crest or marks.
- Branches and people are fictional. Every claim about the real scandal cites a source.

## Deliberate choices

| Usual rule | Here | Reason |
|---|---|---|
| ESLint | oxlint and oxfmt | Matches VETA |
| Coverage of page shells and 3D scenes | Exercised by the browser test instead |
| No mutation | src/ui3d sets properties on Three.js objects, which is how the library works |
