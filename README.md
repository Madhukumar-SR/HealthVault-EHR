# HealthVault EHR
**Blockchain-Based Electronic Health Record System with Secure Data Sharing and Access Control.**

Academic portfolio implementation based on the DBIT ISE 2026–27 major project report by Amogha K Adur, Gurudarshan N, Jashith Gowda M C and Madhukumar S R, under the guidance of Mrs. Pavithra B S.

## Live demo
https://healthvault-ehr.onrender.com

### MetaMask login
On desktop, install/unlock the MetaMask extension and open the live URL. On Android/iOS, open the URL in MetaMask's in-app browser or use [Open in MetaMask Mobile](https://link.metamask.io/dapp/healthvault-ehr.onrender.com). Select a workspace, connect the account, then sign the one-time message. No funds, gas, seed phrase or transaction approval is needed. If the wallet is unavailable, use Explore instant demo to evaluate all sandbox workflows. Free hosting may need a cold start.

## Demo
Three workspaces: Patient, Care Provider and System Admin. Try the patient workspace, grant access to the demo provider, copy the patient demo wallet address, switch to the provider workspace, search and view a sample record, then switch back to revoke access. An administrator can inspect audit and anomaly events.

## Technology
- React + Vite, Node.js + Express, REST API.
- Solidity contract deployed on a **local Ganache EVM**, not a public Ethereum network. Actual transactions, consent checks, record anchors and audit events.
- Browser Web Crypto AES-256-GCM for adding built-in synthetic samples; ciphertext and key are sent over HTTPS to the demo server. Node crypto verifies and decrypts.
- Actual CIDv1 raw SHA-256 content identifiers with a local in-memory content-addressed store; **no IPFS peer network/pinning** is configured. CID generation alone is not distributed storage.
- MetaMask optional one-time nonce challenge and signature verification; this proves wallet ownership but is not a binding to production healthcare roles. Demo roles are deliberately switchable and transact using server-controlled sandbox accounts.
- QR contains fictional emergency information. Admin rapid-access detection is based on demo view events, and the new-country event is explicitly simulated.

## Start
```sh
npm install
npm run build
npm test
npm start
```
Visit http://localhost:10000. Dockerfile and Render configuration provided. Render health check /health.

## Regression tests
The Docker build runs the Node test suite, including cryptographic integrity, Solidity consent, wallet challenge/signature verification, nonce replay and invalid signature rejection, protected HTTP routes, grant/revoke and sign-out. The wallet test uses a disposable locally generated wallet, not a personal MetaMask account.

## Safety and limitations
**Use synthetic records only. Not for real health information or clinical decisions.** This is a sandbox, not a certified or production-ready EHR. Server-managed keys and local EVM are not equivalent to end-to-end encryption or decentralized Ethereum/IPFS. A session-scoped off-chain in-memory store replaces the report's persistent metadata database. Data and consent reset on restarts; revocation cannot undo previously viewed/downloaded information. No private keys are requested from MetaMask. The public deployment does not accept arbitrary medical uploads. No actual geographic tracking or hospital integration is implemented. The report's public-chain deployment, real IPFS pinning, identity verification, durable storage and clinical security review remain future integration tasks.

## Version 2.0 — timed consent and document center
- Fictional patient Aarav Demo (HV-001) and three independently authorized fictional clinicians.
- Patient grants 5, 10, 20, 30 or 60 minutes per doctor; expiry is enforced in Solidity and checked against server time for every retrieval. Renew/revoke, doctor request and patient approval/denial.
- Emergency QR contains a random, revocable, expiring URL to a limited synthetic patient summary. Anyone holding it can view that summary until expiry. It is not a real emergency credential.
- Searchable medical history, sample INR 850 bill, consultation letter, lab summary, and other fixtures. PDF export verifies encrypted bytes against on-chain anchors and writes a retrieval audit event. PDFs are marked fictional and not valid for clinical, legal or payment use.
- Tests cover wallet login, timed contract expiry, separate doctor grants, revoked access, QR revocation and PDF delivery. No real personal details are accepted. A downloaded PDF or previously seen information cannot be revoked. Public demo still uses ephemeral local EVM and in-memory storage.

## Wallet-only access
Set HV_ADMIN_WALLETS and HV_DOCTOR_WALLETS to comma-separated authorized public wallet addresses in Render. Without these settings privileged login is denied. Patient wallets are unprivileged. Sessions are isolated fictional workspaces, not shared clinical accounts. Sign-out destroys the session. No real patient data.

## Clinical workflow upgrade
Patient email/password registration and login use salted scrypt hashes and rate limiting. Wallet login remains available; privileged roles still require wallet allowlists. Accounts and appointment requests are in-memory, synthetic and reset on restart; records remain isolated per session. No email verification, persistent database or real appointment confirmation is provided. OpenEMR-inspired workflow, not copied source code.
