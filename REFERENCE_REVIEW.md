# Reference review — 29 December 2026
Reference: https://healthvault-emb.pages.dev/ and https://github.com/Amoghadur/HealthVault.
The supplied URL could not be loaded in the available web environment. The public repository README and relevant source modules were inspected instead. No reference repository files, deployments, or credentials were changed or reused.

## Findings
- Reference frontend uses React/Vite, Framer Motion, Lenis and wallet contract helpers. Its README has screenshots, but the live UI has not been independently verified.
- The frontend blockchain module targets Sepolia; audit documentation describes historical read-only receipt checks. This is not proof of our app's public-chain deployment.
- The reference records route integrates AES encryption and Pinata; missing JWT can select a mock CID. Our opt-in cloud storage mode fails closed rather than reporting a mock upload as real.
- The reference auth challenge binds a nonce and wallet to an origin. Our existing one-time challenge and role allowlists remain intact.
- Reference audit distinguishes confirmed, reverted and unknown transactions. Our independent implementation adds authenticated, session-scoped receipt verification and local-vs-public network labeling.
- Reference package configuration shows Express backend. Cloudflare Workers/D1/R2 configuration was not located in the inspected source; do not assume they are active merely from the Pages URL.

## Next steps
Run staging CI, then verify real Cloudflare resources, Pinata pin/retrieval, a separately authorized Sepolia test transaction and Pages/backend deployment. Do not deploy confidential data or reuse the reference contract address, credentials, UI assets or deployment resources without permission. No production migration is claimed.
