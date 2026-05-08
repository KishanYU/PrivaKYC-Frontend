const REVOCATION_REGISTRY_KEY = 'privakyc_revocation_registry';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const loadRegistry = () => {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(REVOCATION_REGISTRY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveRegistry = (registry) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(REVOCATION_REGISTRY_KEY, JSON.stringify(registry));
  } catch {
    // ignore storage failures in sandbox mode
  }
};

export const mockRevokeToken = async (tokenId, reason = 'security_revoke') => {
  await delay(700);

  const registry = loadRegistry();
  const txId = `ALGO_TX_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const revokeRecord = {
    tokenId,
    status: 'REVOKED',
    txId,
    confirmedRound: 392818,
    revokedAt: new Date().toISOString(),
    revocationReason: reason,
  };

  saveRegistry({
    ...registry,
    [tokenId]: revokeRecord,
  });

  return revokeRecord;
};

export const mockVerifyProof = async (proof) => {
  await delay(550);
  const tokenId = proof?.tokenId || proof?.proof?.tokenId;

  if (!tokenId) {
    return {
      success: false,
      status: 'INVALID',
      message: 'Proof payload is missing the token identifier.',
    };
  }

  const registry = loadRegistry();
  const entry = registry[tokenId];

  if (entry?.status === 'REVOKED') {
    return {
      success: false,
      status: 'REVOKED',
      message: 'Token has been revoked in the local verification registry.',
      txId: entry.txId,
    };
  }

  return {
    success: true,
    status: 'ACTIVE',
    message: 'Proof is valid and active in the sandbox verification layer.',
    txId: null,
  };
};

export const mockGetRevocationStatus = async (tokenId) => {
  await delay(250);
  const registry = loadRegistry();
  const entry = registry[tokenId];

  return (
    entry || {
      tokenId,
      status: 'ACTIVE',
      txId: null,
      confirmedRound: null,
      revokedAt: null,
      revocationReason: null,
    }
  );
};

export const safeParseJson = (value, fallback) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const formatTokenId = (id) => {
  if (typeof id !== 'string' || id.length <= 12) return id;
  return `${id.slice(0, 6)}...${id.slice(-4)}`;
};

export const formatDateTime = (iso) => {
  const date = new Date(iso);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
