# PrivaKYC Frontend

PrivaKYC is the frontend for a privacy-preserving, zero-knowledge KYC platform built for NMIT Hacks Cyber Security + Blockchain track.

This application is a clean React + Vite + Tailwind UI inspired by modern Indian fintech design systems like Razorpay, with a polished light theme, accessible layout, and strong onboarding flow.

---

## Key Features

- React + Vite JavaScript application
- Tailwind CSS utility styling with a Razorpay-like light fintech palette
- Responsive, mobile-friendly pages and layouts
- WebAuthn integration for device/biometric binding
- Para wallet integration for wallet-based proof anchoring and transaction signing
- Proof sharing with QR code and copy-to-clipboard experience
- Bank simulator for proof verification and result display
- Revocable token management with secure Algorand-style revocation flow
- Emergency recovery / lost-phone revocation experience with local recovery validation
- Local sandbox revocation registry for offline verification fallback
- Compliance comparison page showing Traditional KYC vs PrivaKYC
- Architecture page for system flow and workflow status
- Axios API helpers for backend integration
- Robust fallback utilities and clean error-ready UX

---

## Pages

- `/` — Landing / Home page with a Razorpay-style hero graphic, solution differentiator section, customer-friendly workflow, and blue contact footer
- `/dashboard` — User dashboard with Aadhaar XML upload, biometrics binding, Para wallet connection, selective disclosure, proof generation, and active token list
- `/share` — Share Proof page with QR code and proof details
- `/bank-simulator` — Bank simulator for proof validation and verification result
- `/compliance` — Compliance dashboard with side-by-side comparison table
- `/architecture` — Architecture overview page for system diagrams and workflow status

---

## Installation

```bash
npm install
```

Create a `.env` file at the project root with the backend base URL:

```env
VITE_API_BASE_URL=https://api.privakyc.example
VITE_STATUS_URL=https://status.privakyc.example
```

A sample Aadhaar XML file (`sample-aadhaar.xml`) is included in the project root for testing the file upload functionality.

---

## Development

```bash
npm run dev
```

Open the local Vite URL shown in the terminal to preview the app.

---

## Build

```bash
npm run build
```

A production build is created in the `dist/` folder.

---

## Preview

```bash
npm run preview
```

---

## Project Structure

```text
PrivaKYC Frontend/
├── .env
├── .gitignore
├── index.html
├── package.json
├── postcss.config.cjs
├── tailwind.config.cjs
├── vite.config.js
├── public/
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── routes/
│   │   └── AppRoutes.jsx
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── ShareProofPage.jsx
│   │   ├── BankSimulatorPage.jsx
│   │   ├── CompliancePage.jsx
│   │   └── ArchitecturePage.jsx
│   ├── lib/
│   │   ├── api.js
│   │   └── fallback.js
│   ├── hooks/
│   │   ├── useWebAuthn.js
│   │   └── useParaWallet.js
│   ├── styles/
│   │   └── globals.css
│   └── vite-env.d.ts
└── README.md
```

---

## Technology Stack

- React 18
- Vite 5
- Tailwind CSS 3
- Axios for HTTP requests
- React Router DOM for client-side routing
- Framer Motion for subtle page animations
- React QR Code for proof sharing
- Sonner for toast notifications

---

## Backend Integration

The frontend is prepared to call backend endpoints via `src/lib/api.js`.

Current API helper methods:

- `uploadAadhaarXml(formData)` — upload file data for Aadhaar XML parsing
- `createProof(payload)` — request zero-knowledge proof generation
- `verifyProof(proof)` — send proof for verification
- `getActiveTokens()` — fetch active token list
- `revokeToken(tokenId, reason)` — revoke a token, update the revocation registry, and optionally trigger an n8n revoke automation webhook
- `getRevocationStatus(tokenId)` — query token revocation state
- `getDigiLockerAuthUrl()` — request a secure DigiLocker login URL from the backend
- `processDigiLockerCallback(code)` — complete the DigiLocker callback flow and retrieve extracted identity data
- `generateZkProof(payload)` — generate a temporary ZK proof using DigiLocker data

When `VITE_API_BASE_URL` is not configured, the app falls back to a local sandbox mode that uses a browser `localStorage` revocation registry to keep proof verification and revocation flows working without a backend.

Optional n8n automation can be enabled by setting `VITE_N8N_REVOKE_WEBHOOK` to a valid n8n webhook URL. When configured, every `revokeToken()` call sends a revoke payload to n8n for downstream automation.

The `.env` file controls the backend base URL using `VITE_API_BASE_URL`.

## DigiLocker OAuth2 Integration

The dashboard now supports a DigiLocker import flow for verified Aadhaar/DL data. This flow is designed to keep raw data ephemeral, only using it to generate a zero-knowledge proof before clearing it from memory.

### Frontend flow

1. User clicks **Sign in with DigiLocker**.
2. The frontend requests a secure auth URL from `GET /digilocker/auth`.
3. The browser redirects to DigiLocker for government authentication.
4. After login, the backend handles the callback at `/digilocker/callback` and returns `accessToken` plus `extractedData`.
5. The frontend sends the extracted DOB to `POST /zk/generate-proof` to build a ZK proof without storing raw data.

### Demo flow

For hackathon/demo mode, the app also provides a **Demo callback** action that calls the callback endpoint with a mock code and immediately advances the flow through proof generation.

### Key design points

- Raw DigiLocker fields are kept ephemeral and cleared once proof generation completes.
- The UI reflects the import animation steps: `Importing from DigiLocker → Generating Zero-Knowledge Math Proof → Erasing Raw Data`.
- The resulting proof token is displayed so the next Algorand anchoring step can be performed.

---

## Para Wallet Integration

The dashboard also supports Para wallet connection for wallet-based proof anchoring and transaction signing. When Para wallet is installed in the browser, users can connect from the dashboard and use the connected address to secure the proof flow.

### Frontend flow

1. User clicks **Connect Para wallet**.
2. The frontend detects the Para wallet provider injected into `window`.
3. The wallet prompts the user to approve connection.
4. Once connected, the dashboard displays the connected wallet address.

### Notes

- Para wallet support is implemented via `src/hooks/useParaWallet.js`.
- The integration currently relies on the injected extension provider and does not add new npm dependencies.
- The wallet disconnect button resets the connected address state.

---

## UI / UX Notes

- Light-themed Razorpay-inspired design
- Landing page with a custom hero background image, clear solution differentiation, and a customer-first workflow section
- Clean card-based layout, smooth spacing, and consistent typography
- Accessible form controls, buttons, and alerts
- Mobile-first responsive layout
- Friendly status messaging for binding, proof generation, and emergency revocation
- Secure token revocation flow with biometric verification and Algorand transaction confirmation
- Local sandbox revocation registry for offline or demo mode when backend connectivity is unavailable
- Blue Razorpay-style footer with visible white contact info for clear visibility
- Designed for judges: simple, secure, and polished

---

## Notes for team

- The current app contains placeholder interactions for file upload and proof verification.
- Backend integration should replace mock states with real API responses.
- Keep the UI simple and professional, avoiding unnecessary AI/novelty styling.
- Use the `src/hooks/useWebAuthn.js` hook for WebAuthn device binding.
- Add or update the architecture diagram in `ArchitecturePage.jsx` when the full backend flow is ready.

---

## License

This repository is for the PrivaKYC hackathon frontend implementation.
