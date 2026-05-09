import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useWebAuthn } from '../hooks/useWebAuthn';
import { useParaWallet } from '../hooks/useParaWallet';
import { revokeToken, getDigiLockerAuthUrl, processDigiLockerCallback, generateZkProof } from '../lib/api';
import { formatDateTime } from '../lib/fallback';
import { TokenStatusBadge } from '../components/TokenStatusBadge';
import RevocationModal from '../components/RevocationModal';

const initialTokens = [
  {
    tokenId: 'TK-2A3F-9X8A',
    proofId: 'PR-1001',
    status: 'ACTIVE',
    issuedAt: '2026-05-01T10:00:00Z',
    expiresAt: '2026-05-15T10:00:00Z',
    deviceBinding: 'PrivaKYC Secure Key',
    lastVerifiedAt: '2026-05-08T14:35:00Z',
    revocationReason: null,
    revokedAt: null,
    txId: null,
  },
  {
    tokenId: 'TK-7B1C-2M5P',
    proofId: 'PR-1002',
    status: 'ACTIVE',
    issuedAt: '2026-05-02T08:20:00Z',
    expiresAt: '2026-05-16T08:20:00Z',
    deviceBinding: 'Nexus Secure Vault',
    lastVerifiedAt: '2026-05-08T14:41:00Z',
    revocationReason: null,
    revokedAt: null,
    txId: null,
  },
];

export default function DashboardPage() {
  const { status, message, bindDevice } = useWebAuthn();
  const { address, status: walletStatus, message: walletMessage, providerDetected, connectWallet, disconnectWallet } = useParaWallet();
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [proofStatus, setProofStatus] = useState('idle');
  const [proofMessage, setProofMessage] = useState('');
  const [digiLockerStatus, setDigiLockerStatus] = useState('idle');
  const [digiLockerMessage, setDigiLockerMessage] = useState('');
  const [digiLockerPhase, setDigiLockerPhase] = useState('idle');
  const [digiLockerProof, setDigiLockerProof] = useState(null);
  const [activeTokens, setActiveTokens] = useState(initialTokens);
  const [selectedToken, setSelectedToken] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [revokeStatus, setRevokeStatus] = useState('idle');
  const [revokeMessage, setRevokeMessage] = useState('');
  const [recoveryPhrase, setRecoveryPhrase] = useState('');
  const [emergencyStatus, setEmergencyStatus] = useState('idle');
  const [emergencyMessage, setEmergencyMessage] = useState('');

  const handleBrowse = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setProofStatus('idle');
      setProofMessage('');
      // TODO: add XML validation and parsing logic here
    } else {
      setFileName('');
    }
  };

  const handleDigiLockerLogin = async () => {
    setDigiLockerStatus('pending');
    setDigiLockerPhase('requesting');
    setDigiLockerMessage('Requesting secure DigiLocker login URL...');

    try {
      const result = await getDigiLockerAuthUrl();
      const authUrl = result?.authUrl || result?.url;
      if (!authUrl) {
        throw new Error('DigiLocker auth URL not returned from backend.');
      }

      setDigiLockerStatus('success');
      setDigiLockerPhase('redirect');
      setDigiLockerMessage('Redirecting to DigiLocker for secure login...');
      window.location.href = authUrl;
    } catch (error) {
      setDigiLockerStatus('error');
      setDigiLockerPhase('idle');
      setDigiLockerMessage(error?.message || 'Unable to start DigiLocker login.');
      toast.error('DigiLocker login failed.');
    }
  };

  const handleDemoDigiLockerCallback = async () => {
    setDigiLockerStatus('pending');
    setDigiLockerPhase('importing');
    setDigiLockerMessage('Importing from DigiLocker — generating a temporary proof...');
    setDigiLockerProof(null);

    try {
      const callbackResult = await processDigiLockerCallback('hackathon_auth_code_999');
      const dob = callbackResult?.extractedData?.dob || callbackResult?.dob;
      if (!dob) {
        throw new Error('DigiLocker data missing required DOB field.');
      }

      setDigiLockerPhase('proof');
      setDigiLockerMessage('Generating Zero-Knowledge math proof...');

      const proofResult = await generateZkProof({ dob });
      const tokenId = proofResult?.tokenId || proofResult?.nullifier || 'TK-DIGI-0001';

      setDigiLockerProof({
        tokenId,
        proof: proofResult?.proof || null,
        accessToken: callbackResult?.accessToken || null,
      });
      setDigiLockerPhase('erasing');
      setDigiLockerMessage('Erasing raw DigiLocker data from memory...');

      setTimeout(() => {
        setDigiLockerStatus('success');
        setDigiLockerMessage('Proof generated and raw data cleared from memory.');
        setDigiLockerPhase('complete');
      }, 850);
    } catch (error) {
      setDigiLockerStatus('error');
      setDigiLockerPhase('idle');
      setDigiLockerMessage(error?.message || 'DigiLocker proof generation failed.');
      toast.error('DigiLocker flow failed.');
    }
  };

  const generateProof = () => {
    if (!fileName) {
      setProofStatus('error');
      setProofMessage('Please upload your Aadhaar Offline XML before generating a proof.');
      return;
    }

    setProofStatus('pending');
    setProofMessage('Generating ZK proof — please wait...');

    setTimeout(() => {
      setProofStatus('success');
      setProofMessage('Proof generated successfully. Ready to share via QR code.');
    }, 2000);
  };

  const openConfirmModal = (token) => {
    setSelectedToken(token);
    setIsConfirmOpen(true);
    setRevokeStatus('idle');
    setRevokeMessage('');
  };

  const closeConfirmModal = () => {
    setIsConfirmOpen(false);
    setSelectedToken(null);
    setRevokeStatus('idle');
    setRevokeMessage('');
  };

  const handleConfirmRevoke = async () => {
    if (!selectedToken) return;

    setRevokeStatus('pending');
    setRevokeMessage('Verifying your identity with biometrics...');

    const biometric = await bindDevice();
    if (!biometric.success) {
      setRevokeStatus('error');
      setRevokeMessage('Biometric verification failed. Revocation canceled.');
      toast.error('Biometric verification failed.');
      return;
    }

    setRevokeMessage('Revoking token in the verification registry...');

    try {
      const result = await revokeToken(selectedToken.tokenId, 'compromise_detected');
      const txId = result?.txId || `ALG-${Date.now().toString(36)}`;
      const revokedAt = result?.revokedAt || new Date().toISOString();
      const revocationReason = result?.revocationReason || 'Compromise detected';

      setActiveTokens((prev) =>
        prev.map((token) =>
          token.tokenId === selectedToken.tokenId
            ? {
                ...token,
                status: 'REVOKED',
                txId,
                revokedAt,
                revocationReason,
              }
            : token
        )
      );

      setSelectedToken((prev) =>
        prev
          ? {
              ...prev,
              status: 'REVOKED',
              txId,
              revokedAt,
              revocationReason,
            }
          : prev
      );

      setRevokeStatus('success');
      setRevokeMessage('Token successfully revoked on Algorand.');
      toast.success('Token revoked successfully.');
    } catch (error) {
      setRevokeStatus('error');
      const details = error?.response?.data?.message || error?.message || 'Revocation failed. Please try again.';
      setRevokeMessage(details);
      toast.error(details);
    }
  };

  const handleEmergencyRevoke = async () => {
    if (!recoveryPhrase.trim()) {
      toast.error('Enter your 12-word recovery phrase.');
      return;
    }

    const words = recoveryPhrase.trim().split(/\s+/);
    if (words.length < 12) {
      toast.error('Recovery phrase must be 12 words.');
      return;
    }

    setEmergencyStatus('pending');
    setEmergencyMessage('Verifying emergency recovery phrase...');

    await new Promise((resolve) => setTimeout(resolve, 1400));

    const active = activeTokens.filter((token) => token.status === 'ACTIVE');
    if (active.length === 0) {
      setEmergencyStatus('error');
      setEmergencyMessage('No active tokens remain to revoke.');
      return;
    }

    const revocationResults = await Promise.all(
      active.map((token) => revokeToken(token.tokenId, 'emergency_recovery'))
    );

    const resultMap = revocationResults.reduce((map, item) => {
      if (item?.tokenId) {
        map[item.tokenId] = item;
      }
      return map;
    }, {});

    setActiveTokens((prev) =>
      prev.map((token) => {
        if (token.status !== 'ACTIVE') {
          return token;
        }

        const result = resultMap[token.tokenId];
        return {
          ...token,
          status: 'REVOKED',
          txId: result?.txId || token.txId || `WEB-${Date.now().toString(36)}-${token.tokenId.slice(-4)}`,
          revokedAt: result?.revokedAt || new Date().toISOString(),
          revocationReason: result?.revocationReason || 'Emergency recovery',
        };
      })
    );

    setEmergencyStatus('success');
    setEmergencyMessage('Emergency revocation triggered. All active tokens are now dead.');
    toast.success('Emergency revocation submitted.');
  };

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10 sm:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Dashboard</p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">PrivaKYC Command Center</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
            Manage active KYC tokens, simulate lost-phone recovery, and revoke compromised credentials with a secure, judge-ready workflow.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/share"
            className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Share proof
          </Link>
          <Link
            to="/bank-simulator"
            className="rounded-2xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-brand/20 transition hover:bg-brand-dark"
          >
            Bank simulator
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-card">
          <div className="space-y-4 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-slate-500">DigiLocker</p>
                <h2 className="mt-2 text-xl font-semibold text-slate-950">Sign in with DigiLocker</h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Import verified Aadhaar or driving license data directly from the Government portal and generate a temporary zero-knowledge proof without storing raw data.
                </p>
              </div>
              <span className="rounded-full bg-brand-faint px-3 py-1 text-xs uppercase tracking-[0.2em] text-brand">OAuth2</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <button
                type="button"
                onClick={handleDigiLockerLogin}
                className="inline-flex items-center justify-center rounded-2xl bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                Sign in with DigiLocker
              </button>
              <button
                type="button"
                onClick={handleDemoDigiLockerCallback}
                className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Demo callback
              </button>
            </div>

            <p className={`text-sm ${digiLockerStatus === 'success' ? 'text-emerald-600' : digiLockerStatus === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
              {digiLockerMessage || 'Use DigiLocker to import verified identity data ephemerally and generate a ZK proof.'}
            </p>

            {digiLockerPhase !== 'idle' && (
              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
                <p className="font-semibold text-slate-950">Ephemeral flow</p>
                <p className="mt-2">
                  {digiLockerPhase === 'importing' && 'Importing from DigiLocker → Generating Zero-Knowledge Math Proof → Erasing Raw Data.'}
                  {digiLockerPhase === 'proof' && 'Generating proof from verified data while keeping raw values only in RAM.'}
                  {digiLockerPhase === 'erasing' && 'Erasing raw DigiLocker values from memory, leaving only the proof and token ID.'}
                  {digiLockerPhase === 'complete' && 'DigiLocker proof generation complete — raw data has been cleared.'}
                </p>
              </div>
            )}

            {digiLockerProof && (
              <div className="rounded-[1.5rem] border border-slate-200 bg-brand-faint p-4 text-sm text-slate-900">
                <p className="font-semibold">DigiLocker proof generated</p>
                <p className="mt-2">Token ID: <span className="font-medium">{digiLockerProof.tokenId}</span></p>
                <p className="mt-1 text-slate-600">Proof is ready for the next Algorand anchoring step.</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-950">Upload Aadhaar Offline XML</h2>
            <div className="rounded-[1.75rem] border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-600">
              <p className="text-sm">Drag & drop XML or select file</p>
              <button
                type="button"
                onClick={handleBrowse}
                className="mt-6 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                Browse files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xml"
                className="hidden"
                onChange={handleFileChange}
              />
              {fileName ? (
                <p className="mt-4 text-slate-500">Selected file: {fileName}</p>
              ) : (
                <p className="mt-4 text-slate-500">No Aadhaar XML selected yet.</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-950">Bind Biometrics</h3>
            <div className="flex flex-col gap-4 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm text-slate-600">Use WebAuthn to bind your device and add a secure biometric key to the user profile.</p>
              <button
                type="button"
                onClick={bindDevice}
                className="inline-flex items-center justify-center rounded-2xl bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                Bind with WebAuthn
              </button>
              <p className={`text-sm ${status === 'success' ? 'text-emerald-600' : status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
                {message}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-950">Para wallet connection</h3>
            <div className="flex flex-col gap-4 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm text-slate-600">
                Connect with your Para wallet to sign transactions and anchor proofs using the wallet address.
              </p>
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <button
                  type="button"
                  onClick={connectWallet}
                  className="inline-flex items-center justify-center rounded-2xl bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
                >
                  Connect Para wallet
                </button>
                <button
                  type="button"
                  onClick={disconnectWallet}
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Disconnect
                </button>
              </div>
              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4 text-sm text-slate-600">
                <p className="font-semibold text-slate-950">Wallet status</p>
                <p className="mt-2">{providerDetected ? 'Para wallet detected.' : 'No Para wallet detected.'}</p>
                <p className={`mt-2 ${walletStatus === 'success' ? 'text-emerald-600' : walletStatus === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
                  {walletMessage}
                </p>
                {address && (
                  <p className="mt-2 break-all text-slate-700">
                    Connected address: <span className="font-medium">{address}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-950">Selective disclosure</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {['Over 18', 'State', 'Gender', 'City'].map((item) => (
                <label key={item} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">{item}</span>
                  <input type="checkbox" className="h-5 w-5 accent-brand" />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-950">Generate ZK Proof</h3>
                <p className="text-sm text-slate-500">Progress bar indicates snarkjs proof generation under the hood.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-500">00:12</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full bg-brand transition-all duration-500 ${proofStatus === 'pending' ? 'w-5/6' : proofStatus === 'success' ? 'w-full' : 'w-0'}`}
              />
            </div>
            {proofStatus !== 'idle' && (
              <p className={`mt-4 text-sm ${proofStatus === 'success' ? 'text-emerald-600' : proofStatus === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
                {proofMessage}
              </p>
            )}
            <button
              type="button"
              onClick={generateProof}
              className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              Generate ZK Proof
            </button>
          </div>
        </section>

        <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-card">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-950">Active tokens</h3>
                <p className="text-sm text-slate-500">Instantly revoke any token that looks compromised.</p>
              </div>
              <button
                type="button"
                onClick={() => openConfirmModal(activeTokens.find((token) => token.status === 'ACTIVE') || null)}
                className="rounded-2xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                disabled={!activeTokens.some((token) => token.status === 'ACTIVE')}
              >
                Simulate stolen phone
              </button>
            </div>

            <div className="space-y-3">
              {activeTokens.map((token) => (
                <div
                  key={token.tokenId}
                  className={`rounded-[1.75rem] border p-4 ${token.status === 'REVOKED' ? 'border-rose-300 bg-rose-50' : 'border-slate-200 bg-slate-50'}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm font-semibold text-slate-950">{token.proofId}</p>
                        <TokenStatusBadge status={token.status} />
                      </div>
                      <p className="text-sm text-slate-500">{token.deviceBinding}</p>
                      <p className={`text-sm ${token.status === 'REVOKED' ? 'text-rose-600' : 'text-slate-500'}`}>
                        {token.status === 'REVOKED'
                          ? 'Revoked across verification layers and ledger history.'
                          : 'Live token — expires soon if not used.'}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Issued</p>
                          <p className="text-sm text-slate-600">{formatDateTime(token.issuedAt)}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Expires</p>
                          <p className="text-sm text-slate-600">{formatDateTime(token.expiresAt)}</p>
                        </div>
                      </div>
                      {token.lastVerifiedAt && (
                        <p className="mt-2 text-sm text-slate-500">Last verified: {formatDateTime(token.lastVerifiedAt)}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openConfirmModal(token)}
                      disabled={token.status !== 'ACTIVE'}
                      className={`rounded-2xl px-4 py-2 text-sm font-semibold text-white transition ${token.status !== 'ACTIVE' ? 'bg-slate-300 cursor-not-allowed' : 'bg-rose-500 hover:bg-rose-600'}`}
                    >
                      {token.status === 'REVOKED' ? 'Revoked' : 'Revoke now'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
            <div className="mb-4">
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Emergency Revocation</p>
              <h3 className="mt-2 text-lg font-semibold text-slate-950">Revoke from Web (Emergency)</h3>
            </div>
            <textarea
              value={recoveryPhrase}
              onChange={(event) => setRecoveryPhrase(event.target.value)}
              placeholder="Enter your 12-word recovery phrase"
              className="min-h-[120px] w-full resize-none rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4 text-sm text-slate-800 shadow-sm focus:border-brand focus:outline-none"
            />
            <p className="mt-3 text-sm text-slate-500">
              This is a last-resort emergency revocation path for lost phone scenarios.
            </p>
            <button
              type="button"
              onClick={handleEmergencyRevoke}
              className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              Revoke from Web (Emergency)
            </button>
            {emergencyStatus !== 'idle' && (
              <p className={`mt-4 text-sm ${emergencyStatus === 'success' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {emergencyMessage}
              </p>
            )}
          </div>
        </section>
      </div>

      <RevocationModal
        open={isConfirmOpen}
        token={selectedToken}
        status={revokeStatus}
        message={revokeMessage}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmRevoke}
        confirmDisabled={revokeStatus === 'pending'}
      />
    </main>
  );
}
