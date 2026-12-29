# Cloud and Sepolia integration (staging)
This branch adds an opt-in synthetic proof workflow, not a completed EHR migration. Existing Render/Ganache app and its authentication remain unchanged. No real personal or medical records may be uploaded. Pinata publishes encrypted synthetic bytes to IPFS; public chains and IPFS are not erasable. No automatic deployment or spending.

## Setup prerequisites
- Existing authorized Cloudflare account, private R2 bucket, D1 database and Worker; verify free allowances before use.
- Pinata JWT with minimum upload scope, Alchemy Sepolia HTTPS RPC and disposable test-only wallet with free faucet ETH.
- Distinct disposable doctor and administrator public addresses.
- Set Worker secrets HV_STORAGE_TOKEN (long random value) and PINATA_JWT using provider secret settings. Never commit credentials or expose them to the frontend.
- Copy cloud/wrangler.example.toml to an untracked local cloud/wrangler.toml, substitute existing resource identifiers, apply cloud/schema.sql to D1 and deploy only after reviewing free limits.
- Run from repository root: npm install; npm run compile:hardhat. Set SEPOLIA_RPC_URL, SEPOLIA_PRIVATE_KEY, HV_TEST_DOCTOR_ADDRESS, HV_TEST_ADMIN_ADDRESS, HV_STORAGE_URL and HV_STORAGE_TOKEN in your private terminal environment. Run npm run proof:sepolia. The script stores an AES-256-GCM synthetic blob, reads it back from R2, verifies its SHA-256 and decrypts locally, deploys the existing Solidity contract and checks the on-chain digest and Pinata CID. It prints public testnet proof only. It deliberately does not persist the ephemeral decryption key.
- Cloudflare Pages option: npm run build; deploy dist with the repository-root functions folder, only after Render backend functionality is verified. Configure emergency URL origin on a staging backend before using that workflow. Existing app still requires its Node backend; Pages is not a backend replacement.
- Run npm test and manual wallet, consent, upload/retrieval, QR and PDF smoke tests before any main branch merge. Independently verify Worker/D1/R2, IPFS retrieval, transaction receipt, frontend and deployed revision. No cloud integrations are claimed live until verified.

## Remaining
Migrate session/user metadata and key management to persistent storage with proper identity; integrate public-chain mode into the app without using production data; review cross-origin/security configuration; execute cloud and blockchain tests. VS Code is optional developer tooling. The existing React/Vite, MetaMask, Solidity, Ethers, AES, Git and GitHub remain available.

## Verification on 29 December 2026
Four credential-free Worker tests passed on Node.js 22 using exact copies of the committed worker and test file (Git blob hashes checked). Mock D1/R2 only. IPFS gateway comparison is now part of the live proof script. Cloud credentials, live transactions, full EHR build and migration remain unverified; do not activate Pages or merge into production until those checks are complete.

## Optional application storage integration
The existing synthetic record upload and retrieval paths now call the authenticated Worker when HV_CLOUD_STORAGE_MODE=synthetic. Set HV_STORAGE_URL and HV_STORAGE_TOKEN in a private staging server environment only. Default is local; cloud mode fails closed if configuration or content verification fails. The on-chain anchor uses the Pinata CID, and downloaded encrypted bytes are checked against the stored SHA-256 anchor before decryption. Session keys and identity remain ephemeral. Cloud mode is not approved for actual medical data. The public-chain proof remains a separate operator-run test, not the live EHR chain. Do not enable on public hosting without quota and full integration review.

Seven cloud unit tests passed on Node 22.16.0, using exact committed file bytes (verified Git blob hashes), including authenticated round trip, fail-closed configuration and tamper detection. These are mock tests, not live Cloudflare/Pinata/Sepolia checks; the full application build and regression tests have not been run in this environment.
