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
  if (!hasBackend) {
    return mockRevokeToken(tokenId, reason);
  }

  const response = await api.post('/tokens/revoke', { tokenId, reason });
  return response.data;
};

export const getRevocationStatus = async (tokenId) => {
  if (!hasBackend) {
    return mockGetRevocationStatus(tokenId);
  }

  const response = await api.get(`/tokens/${tokenId}/status`);
  return response.data;
};

export default api;
