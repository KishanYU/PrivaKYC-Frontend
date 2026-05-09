import axios from 'axios';
import { mockRevokeToken, mockVerifyProof, mockGetRevocationStatus } from './fallback';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || undefined,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const hasBackend = Boolean(import.meta.env.VITE_API_BASE_URL);
const n8nRevokeWebhook = import.meta.env.VITE_N8N_REVOKE_WEBHOOK || null;

const triggerN8nRevokeWebhook = async (payload) => {
  if (!n8nRevokeWebhook) {
    return null;
  }

  try {
    return await axios.post(n8nRevokeWebhook, payload, {
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.warn('n8n revoke webhook failed:', error?.message || error);
    return null;
  }
};

export const getStatus = async () => {
  if (!hasBackend) {
    return { status: 'sandbox', message: 'Running in local verification mode' };
  }

  const response = await api.get('/status');
  return response.data;
};

export const uploadAadhaarXml = async (formData) => {
  const response = await api.post('/aadhaar/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const createProof = async (payload) => {
  const response = await api.post('/proof/generate', payload);
  return response.data;
};

export const getDigiLockerAuthUrl = async () => {
  const response = await api.get('/digilocker/auth');
  return response.data;
};

export const processDigiLockerCallback = async (code = 'hackathon_auth_code_999') => {
  const response = await api.get(`/digilocker/callback?code=${encodeURIComponent(code)}`);
  return response.data;
};

export const generateZkProof = async (payload) => {
  const response = await api.post('/zk/generate-proof', payload);
  return response.data;
};

export const verifyProof = async (proof) => {
  if (!hasBackend) {
    return mockVerifyProof(proof);
  }

  const response = await api.post('/proof/verify', { proof });
  return response.data;
};

export const getActiveTokens = async () => {
  if (!hasBackend) {
    return [];
  }

  const response = await api.get('/tokens');
  return response.data;
};

export const revokeToken = async (tokenId, reason = 'user_request') => {
  let result;

  if (!hasBackend) {
    result = await mockRevokeToken(tokenId, reason);
  } else {
    const response = await api.post('/tokens/revoke', { tokenId, reason });
    result = response.data;
  }

  await triggerN8nRevokeWebhook({
    tokenId,
    reason,
    timestamp: new Date().toISOString(),
    source: hasBackend ? 'backend-revoke' : 'sandbox-revoke',
  });

  return result;
};

export const getRevocationStatus = async (tokenId) => {
  if (!hasBackend) {
    return mockGetRevocationStatus(tokenId);
  }

  const response = await api.get(`/tokens/${tokenId}/status`);
  return response.data;
};

export default api;
