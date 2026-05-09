import { useEffect, useState } from 'react';

function getParaWalletProvider() {
  if (typeof window === 'undefined') {
    return null;
  }

  const aptosProvider = window.aptos;
  const paraProvider = window.para || window.paraWallet || window.para_wallet;

  if (aptosProvider && (aptosProvider.isParaWallet || aptosProvider.connect || aptosProvider.account)) {
    return aptosProvider;
  }

  if (paraProvider && (paraProvider.connect || paraProvider.account || paraProvider.getAccount)) {
    return paraProvider;
  }

  return null;
}

async function getProviderAccount(provider) {
  if (!provider) {
    return null;
  }

  try {
    if (typeof provider.account === 'function') {
      const result = await provider.account();
      return result?.address || result?.account || result;
    }

    if (typeof provider.getAccount === 'function') {
      const result = await provider.getAccount();
      return result?.address || result?.account || result;
    }
  } catch {
    // ignore failures while probing account state
  }

  return null;
}

export function useParaWallet() {
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('Connect Para wallet to sign transactions and proofs.');
  const [providerDetected, setProviderDetected] = useState(false);

  useEffect(() => {
    const provider = getParaWalletProvider();
    if (!provider) {
      setProviderDetected(false);
      setStatus('idle');
      setMessage('Para wallet not detected. Install the Para wallet browser extension.');
      return;
    }

    setProviderDetected(true);
    setMessage('Para wallet detected. Connect to continue.');

    const checkConnected = async () => {
      const account = await getProviderAccount(provider);
      if (account) {
        setAddress(account);
        setStatus('success');
        setMessage('Para wallet connected.');
      }
    };

    checkConnected();
  }, []);

  const connectWallet = async () => {
    const provider = getParaWalletProvider();
    if (!provider) {
      setProviderDetected(false);
      setStatus('error');
      setMessage('Para wallet extension not available in this browser.');
      return;
    }

    setStatus('pending');
    setMessage('Waiting for Para wallet approval...');

    try {
      const result = await provider.connect();
      const addressFromConnect =
        typeof result === 'string'
          ? result
          : result?.address || result?.account || result;
      const account = addressFromConnect || (await getProviderAccount(provider));

      if (!account) {
        throw new Error('No address returned from Para wallet.');
      }

      setAddress(account);
      setStatus('success');
      setMessage('Para wallet connected successfully.');
    } catch (error) {
      const errorMessage = error?.message || 'Unable to connect Para wallet.';
      setStatus('error');
      setMessage(errorMessage);
    }
  };

  const disconnectWallet = async () => {
    const provider = getParaWalletProvider();
    if (provider && typeof provider.disconnect === 'function') {
      try {
        await provider.disconnect();
      } catch {
        // ignore disconnect failures
      }
    }

    setAddress('');
    setStatus('idle');
    setMessage('Para wallet disconnected.');
  };

  return {
    address,
    status,
    message,
    providerDetected,
    connectWallet,
    disconnectWallet,
  };
}
