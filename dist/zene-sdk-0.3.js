/**
 * Zene SDK v0.2.0
 * Sign in with Zene — on-chain identity for any app
 * https://zene.network
 *
 * Usage:
 *   <script src="https://cdn.jsdelivr.net/gh/zene-network/zene-sdk/dist/zene-sdk.js"></script>
 *   <script>
 *     Zene.init({ appName: 'My App' });
 *     // then call Zene.signIn() on button click
 *   </script>
 */
(function(global) {
  'use strict';

  const VERSION = '0.3.0';
  const DEFAULT_AUTH_URL = 'https://zene.network';
  const SIGNIN_PATH = '/auth/signin';
  const ICON_URL = 'https://zene.network/icon-teal-hires.png';
  const POPUP_WIDTH = 420;
  const FUJI_RPC = 'https://api.avax-test.network/ext/bc/C/rpc';
  const REGISTRY_ADDRESS = '0x8C44d507C71Fa29E7eD15Ac36678F247ad5516CF';
  const RESOLVE_SELECTOR = '0x5c23bdf5';
  const ARWEAVE_SIGNIN_URL = 'https://node1.irys.xyz/kDRgb85nkNFZ1D-dh894NScXqQ0s-RZg4WUX8qX8Qg0';

  // ============ On-chain resolve ============
  // Ask auth server to resolve credentialId → address on-chain
  async function resolveOnChain(credentialId) {
    const res = await fetch(DEFAULT_AUTH_URL + '/auth/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentialId }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.address && data.address !== '0x0000000000000000000000000000000000000000' ? data.address : null;
  }
  const POPUP_HEIGHT = 600;

  // ============ Styles ============

  const MODAL_CSS = `
    .zene-overlay {
      position:fixed;inset:0;z-index:99999;
      background:rgba(0,0,0,0.7);backdrop-filter:blur(8px);
      display:flex;align-items:center;justify-content:center;
      padding:20px;opacity:0;transition:opacity 0.2s;
      font-family:'Space Grotesk',system-ui,-apple-system,sans-serif;
    }
    .zene-overlay.open { opacity:1; }
    .zene-card {
      background:rgba(12,12,20,0.97);border:1px solid rgba(0,229,199,0.2);
      border-radius:20px;padding:32px 28px;width:380px;max-width:92vw;
      position:relative;
      animation:zeneSlideUp 0.3s ease-out;
      box-shadow:0 25px 60px rgba(0,0,0,0.5);
    }
    @keyframes zeneSlideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
    .zene-card .zene-close {
      position:absolute;top:16px;right:16px;background:none;border:none;
      color:rgba(255,255,255,0.4);font-size:20px;cursor:pointer;transition:color 0.2s;
    }
    .zene-card .zene-close:hover { color:#fff; }
    .zene-card .zene-logo {
      display:flex;align-items:center;gap:10px;margin-bottom:24px;
    }
    .zene-card .zene-logo img { height:36px;border-radius:8px; }
    .zene-card .zene-logo span { font-size:20px;font-weight:700;color:#f0eef8; }
    .zene-btn-passkey {
      width:100%;padding:14px;border:none;border-radius:12px;
      background:linear-gradient(135deg,#00E5C7,#00B4D8);color:#0a0a14;
      font-size:15px;font-weight:700;font-family:'Space Grotesk',sans-serif;
      cursor:pointer;transition:opacity 0.2s;
    }
    .zene-btn-passkey:hover { opacity:0.85; }
    .zene-btn-passkey:active { transform:scale(0.98); }
    .zene-btn-google {
      width:100%;padding:13px;border:1px solid rgba(255,255,255,0.12);border-radius:12px;
      background:transparent;color:#f0eef8;
      font-size:14px;font-weight:600;font-family:'Space Grotesk',sans-serif;
      cursor:pointer;transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:10px;
    }
    .zene-btn-google:hover { border-color:rgba(255,255,255,0.25);background:rgba(255,255,255,0.03); }
    .zene-btn-google:active { transform:scale(0.98); }
    .zene-btn-google svg { width:18px;height:18px; }
    .zene-divider {
      height:1px;background:rgba(255,255,255,0.06);margin:20px 0;
    }
    .zene-footer { text-align:center;margin-top:20px;font-size:11px;color:#8a86a0; }
    .zene-error { color:#FF6B9D;font-size:13px;margin-top:12px;min-height:18px;text-align:center; }
    .zene-success { text-align:center; }
    .zene-success .zene-check { font-size:48px;margin-bottom:16px; }
    .zene-success .zene-addr {
      font-family:'DM Mono',monospace;font-size:11px;color:#00E5C7;
      word-break:break-all;margin:16px 0;
    }
    .zene-spinner {
      width:24px;height:24px;border:2px solid rgba(255,255,255,0.1);
      border-top-color:#00E5C7;border-radius:50%;
      animation:zeneSpin 0.6s linear infinite;margin:16px auto;
    }
    @keyframes zeneSpin { to { transform:rotate(360deg); } }
    .zene-badge {
      display:inline-block;padding:3px 10px;
      background:rgba(255,255,255,0.05);border-radius:8px;
      font-size:12px;color:#8a86a0;margin-bottom:16px;
    }
    .zene-status {
      margin-top:12px;padding:10px 14px;border-radius:8px;
      font-size:12px;font-family:'DM Mono',monospace;
    }
    .zene-gate {
      position:fixed;inset:0;z-index:99998;
      background:#0a0a14;
      display:flex;align-items:center;justify-content:center;
      padding:20px;transition:opacity 0.4s;
      font-family:'Space Grotesk',system-ui,-apple-system,sans-serif;
    }
    .zene-gate.hidden { opacity:0;pointer-events:none; }
    .zene-gate-card {
      background:rgba(12,12,20,0.97);border:1px solid rgba(0,229,199,0.15);
      border-radius:24px;padding:40px 32px;max-width:440px;width:100%;text-align:center;
    }
    .zene-gate-card .zene-gate-logo img { height:64px; }
    .zene-gate-card h1 { font-size:22px;font-weight:700;margin:16px 0 8px;color:#f0eef8; }
    .zene-gate-card .zene-gate-sub { font-size:14px;color:#8a86a0;margin-bottom:28px;line-height:1.5; }
    .zene-gate-btn {
      width:100%;padding:16px;border:none;border-radius:14px;
      background:linear-gradient(135deg,#00E5C7,#00B4D8);color:#0a0a14;
      font-family:'Space Grotesk',sans-serif;font-size:16px;font-weight:700;
      cursor:pointer;transition:all 0.2s;
    }
    .zene-gate-btn:hover { transform:translateY(-1px);box-shadow:0 4px 20px rgba(0,229,199,0.3); }
    .zene-gate-trust {
      font-size:11px;color:#8a86a0;margin-top:20px;line-height:1.5;
    }
    .zene-gate-trust a { color:#00E5C7;text-decoration:none; }
    @media(max-width:600px){ .zene-gate-card { padding:32px 20px; } }
  `;

  const GOOGLE_SVG = '<svg viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>';

  // ============ State ============

  let config = {
    authUrl: DEFAULT_AUTH_URL,
    appName: '',
    storage: 'session',  // 'session' | 'local'
    onSignIn: null,
    onSignOut: null,
    onError: null,
    gate: false,
  };
  let currentUser = null;
  let overlayEl = null;
  let styleEl = null;
  let popupRef = null;
  let messageListener = null;
  let gateEl = null;

  // ============ Platform Detection ============

  const isTelegram = !!(
    (typeof window !== 'undefined') &&
    (window.Telegram?.WebApp?.initData || navigator.userAgent.includes('Telegram'))
  );
  const isIframe = typeof window !== 'undefined' && window !== window.top;
  const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|Android/i.test(navigator.userAgent);

  // ============ Helpers ============

  function getStore() {
    return config.storage === 'local' ? localStorage : sessionStorage;
  }

  function saveUser(address, token) {
    const store = getStore();
    store.setItem('zene_address', address);
    store.setItem('zene_token', token || '');
  }

  function clearUser() {
    const store = getStore();
    store.removeItem('zene_address');
    store.removeItem('zene_token');
    // Clean both just in case storage type changed
    sessionStorage.removeItem('zene_address');
    sessionStorage.removeItem('zene_token');
    localStorage.removeItem('zene_address');
    localStorage.removeItem('zene_token');
  }

  function restoreUser() {
    const store = getStore();
    const address = store.getItem('zene_address');
    if (address) {
      return { address, token: store.getItem('zene_token') };
    }
    return null;
  }

  function emitError(msg) {
    if (config.onError) config.onError(msg);
  }

  function injectStyles() {
    if (styleEl) return;
    styleEl = document.createElement('style');
    styleEl.textContent = MODAL_CSS;
    document.head.appendChild(styleEl);
    if (!document.querySelector('link[href*="Space+Grotesk"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=DM+Mono:wght@300;400&display=swap';
      document.head.appendChild(link);
    }
  }

  function getSigninUrl(method) {
    let returnTo = window.location.href.split('?')[0] + '?zene_callback=1';
    // If in Telegram, redirect back to the bot after auth
    if (isTelegram && config.telegramBot) {
      returnTo = 'https://t.me/' + config.telegramBot;
    }
    const redirect = encodeURIComponent(returnTo);
    let url = config.authUrl + SIGNIN_PATH + '?redirect=' + redirect;
    if (config.appName) url += '&app=' + encodeURIComponent(config.appName);
    if (method) url += '&method=' + method;
    return url;
  }

  // ============ Popup + postMessage ============

  function openPopup(url) {
    const left = (screen.width - POPUP_WIDTH) / 2;
    const top = (screen.height - POPUP_HEIGHT) / 2;
    const popup = window.open(
      url, 'zene-signin',
      `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},scrollbars=yes`
    );

    // Popup blocked? Fall back to new tab
    if (!popup || popup.closed) {
      window.open(url, '_blank');
      return null;
    }

    return popup;
  }

  function listenForPopupResult() {
    if (messageListener) window.removeEventListener('message', messageListener);

    messageListener = function(event) {
      // Accept messages from auth server origin
      const authOrigin = new URL(config.authUrl).origin;
      if (event.origin !== authOrigin) return;

      const data = event.data;
      if (data?.type === 'zene-auth-result' && data.address) {
        completeSignIn(data.address, data.token);
        if (popupRef && !popupRef.closed) popupRef.close();
        popupRef = null;
        window.removeEventListener('message', messageListener);
        messageListener = null;
      }
    };

    window.addEventListener('message', messageListener);
  }

  // ============ UI ============

  function createOverlay() {
    if (overlayEl) { overlayEl.remove(); overlayEl = null; }
    const badge = config.appName ? `<div class="zene-badge">→ ${config.appName}</div>` : '';

    const div = document.createElement('div');
    div.className = 'zene-overlay';
    div.innerHTML = `
      <div class="zene-card">
        <button class="zene-close" onclick="Zene.close()">✕</button>
        <div class="zene-logo">
          <img src="${ICON_URL}" alt="Zene">
          <span>zene</span>
        </div>
        ${badge}
        <div id="zene-body">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <div id="zene-step1" style="width:24px;height:24px;border-radius:50%;background:#00E5C7;color:#0a0a14;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">1</div>
            <span style="font-size:14px;font-weight:600;color:#f0eef8">Create Passkey</span>
          </div>
          <button class="zene-btn-passkey" id="zene-pk-btn" onclick="Zene._doPasskey()">Sign in with Passkey</button>
          <div id="zene-status" class="zene-status" style="display:none"></div>
          <div class="zene-divider"></div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <div id="zene-step2" style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,0.08);color:#8a86a0;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">2</div>
            <span id="zene-step2-label" style="font-size:14px;font-weight:600;color:#8a86a0">Link Google Account</span>
          </div>
          <button class="zene-btn-google" id="zene-g-btn" onclick="Zene._doGoogle()" disabled style="opacity:0.3;cursor:not-allowed">${GOOGLE_SVG} Sign in with Google</button>
          <div class="zene-error" id="zene-error"></div>
          <div class="zene-footer">Two factors. One identity. Secured on Avalanche.</div>
        </div>
      </div>
    `;
    div.addEventListener('click', (e) => { if (e.target === div) Zene.close(); });
    document.body.appendChild(div);
    overlayEl = div;
    requestAnimationFrame(() => div.classList.add('open'));
  }

  function showError(msg) {
    const el = document.getElementById('zene-error');
    if (el) el.textContent = msg;
  }

  function showSpinner(msg) {
    const body = document.getElementById('zene-body');
    if (body) {
      body.innerHTML = `
        <div class="zene-spinner"></div>
        <div style="color:#8a86a0;font-size:13px;text-align:center">${msg || 'Verifying...'}</div>
      `;
    }
  }

  function showSuccess(address) {
    const body = document.getElementById('zene-body');
    if (body) {
      const short = address.slice(0, 6) + '...' + address.slice(-4);
      body.innerHTML = `
        <div class="zene-success">
          <div class="zene-check">✅</div>
          <h2 style="font-size:20px;font-weight:700;color:#f0eef8;margin-bottom:4px">Signed in</h2>
          <div class="zene-addr">${address}</div>
          <div style="font-size:12px;color:#8a86a0;margin-bottom:20px">Identity on Avalanche ⛓</div>
          <button class="zene-btn-passkey" onclick="Zene.close()">Continue</button>
        </div>
      `;
    }
  }

  // ============ Gate ============

  function renderGate() {
    if (gateEl) return;
    const gateOpts = typeof config.gate === 'object' ? config.gate : {};
    const title = gateOpts.title || 'This content is gated';
    const subtitle = gateOpts.subtitle || 'You need a Zene identity to view this content.';
    const showTrust = gateOpts.trustNote !== false;

    const div = document.createElement('div');
    div.className = 'zene-gate';
    div.innerHTML = `
      <div class="zene-gate-card">
        <div class="zene-gate-logo"><img src="${ICON_URL}" alt="Zene"></div>
        <h1>${title}</h1>
        <div class="zene-gate-sub">${subtitle}</div>
        <button class="zene-gate-btn" onclick="Zene.signIn()">Continue with Zene</button>
        ${showTrust ? '<div class="zene-gate-trust">Sign-in runs on an <a href="https://gateway.irys.xyz/kDRgb85nkNFZ1D-dh894NScXqQ0s-RZg4WUX8qX8Qg0" target="_blank">immutable Arweave page</a>.<br>Your Google identity never leaves your browser.</div>' : ''}
      </div>
    `;
    document.body.appendChild(div);
    gateEl = div;
  }

  function dismissGate() {
    if (!gateEl) return;
    gateEl.classList.add('hidden');
    setTimeout(() => { gateEl?.remove(); gateEl = null; }, 400);
  }

  // ============ Sign-in Completion ============

  function completeSignIn(address, token) {
    currentUser = { address, token };
    saveUser(address, token);
    dismissGate();
    if (overlayEl) showSuccess(address);
    if (config.onSignIn) config.onSignIn(currentUser);
  }

  // ============ Callback Handler ============

  function handleCallback() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('zene_callback') !== '1') return false;

    const address = params.get('address');
    const token = params.get('token');

    // Clean URL
    const url = new URL(window.location);
    url.searchParams.delete('zene_callback');
    url.searchParams.delete('address');
    url.searchParams.delete('token');
    window.history.replaceState({}, '', url);

    if (address) {
      // Clean up passkey partial state
      sessionStorage.removeItem('zene_passkey_address');
      sessionStorage.removeItem('zene_passkey_token');
      completeSignIn(address, token);
      return true;
    }
    return false;
  }

  // ============ Passkey (same-origin only) ============

  function getRpId() {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'localhost';
    // Extract root domain (last 2 parts)
    const parts = hostname.split('.');
    if (parts.length >= 2) return parts.slice(-2).join('.');
    return hostname;
  }

  function isSameOriginPasskey() {
    const authOrigin = new URL(config.authUrl).origin;
    const rpId = getRpId();
    const authHost = new URL(config.authUrl).hostname;
    // Same origin, or both under same root domain
    const authRoot = authHost.split('.').slice(-2).join('.');
    return rpId === authRoot || window.location.origin === authOrigin;
  }

  // ============ Public API ============

  const Zene = {
    version: VERSION,

    init(opts = {}) {
      config = { ...config, ...opts };
      if (opts.authUrl) config.authUrl = opts.authUrl.replace(/\/$/, '');
      injectStyles();

      // Check if returning from Arweave with identity hash
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const arweaveHash = fragment.get('zene_hash');
      if (arweaveHash) {
        const addr = sessionStorage.getItem('zene_passkey_address');
        console.log('[Zene] Returning from Arweave with hash:', arweaveHash);
        // Clean fragment
        history.replaceState(null, '', window.location.pathname + window.location.search);
        if (addr) {
          Zene._registerHash(arweaveHash, addr);
        } else {
          // No address — just complete with hash as placeholder
          completeSignIn(arweaveHash.slice(0, 42), '');
        }
        return Zene;
      }

      // Handle OAuth/passkey callback
      if (handleCallback()) return Zene;

      // Restore existing session
      const saved = restoreUser();
      if (saved) {
        currentUser = saved;
        if (config.onSignIn) config.onSignIn(currentUser);
      }

      // Render gate if enabled and not signed in
      if (config.gate && !currentUser) {
        renderGate();
      }

      return Zene;
    },

    async signIn() {
      if (currentUser) {
        if (config.onSignIn) config.onSignIn(currentUser);
        return;
      }

      // Telegram WebView: always redirect to external browser (both steps happen there)
      if (isTelegram) {
        const url = getSigninUrl();
        if (window.Telegram?.WebApp?.openLink) {
          window.Telegram.WebApp.openLink(url, { try_instant_view: false });
        } else {
          window.open(url, '_blank');
        }
        return;
      }

      // Unified flow: try passkey → check on-chain → sign in or register
      if (isSameOriginPasskey() && !isIframe) {
        try {
          await this._unifiedPasskey();
          return;
        } catch (e) {
          if (e.name === 'NotAllowedError') {
            // User cancelled passkey — show registration modal
            injectStyles();
            createOverlay();
            return;
          }
          // Other error — show as error
          emitError(e.message);
        }
      } else {
        // Cross-origin: use popup
        this._passkeyPopup();
      }
    },

    signOut() {
      currentUser = null;
      clearUser();
      if (config.onSignOut) config.onSignOut();
    },

    close() {
      if (overlayEl) {
        overlayEl.classList.remove('open');
        setTimeout(() => { overlayEl?.remove(); overlayEl = null; }, 200);
      }
    },

    getUser() { return currentUser; },
    isSignedIn() { return !!currentUser; },

    // ============ Internal Methods ============

    async _unifiedPasskey() {
      const rpId = getRpId();
      const b64encode = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      // Try credentials.get() first (returning user)
      let cred;
      try {
        cred = await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rpId: rpId,
            userVerification: 'preferred',
            timeout: 60000,
          },
        });
      } catch (e) {
        console.log('[Zene] credentials.get() failed:', e.name, e.message);
        if (e.name === 'NotAllowedError') throw e; // user cancelled
        // No credential found — fall through to create
        cred = null;
      }

      if (cred) {
        // Got a credential — check on-chain
        console.log('[Zene] credentials.get() succeeded, credId:', cred.id);
        const address = await resolveOnChain(cred.id);
        console.log('[Zene] on-chain resolve:', address);
        if (address) {
          // Existing user — sign in!
          completeSignIn(address, '');
          return;
        }
        // Credential exists locally but not on-chain — need to register it
        // Store credential ID for registration step
        sessionStorage.setItem('zene_passkey_credId', cred.id);
      }

      // No credential or not on-chain — create new passkey
      if (!cred) {
        const visitorId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
        const regRes = await fetch(config.authUrl + '/auth/register/options', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
        });
        if (!regRes.ok) throw new Error('Failed to start passkey');
        const regOpts = await regRes.json();
        const b64decode = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

        cred = await navigator.credentials.create({
          publicKey: {
            challenge: b64decode(regOpts.challenge),
            rp: { name: regOpts.rp.name, id: rpId },
            user: { id: b64decode(regOpts.user.id), name: regOpts.user.name, displayName: regOpts.user.displayName },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
            authenticatorSelection: { authenticatorAttachment: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? 'platform' : 'cross-platform', userVerification: 'preferred', residentKey: 'preferred' },
            timeout: 60000,
            attestation: 'none',
          },
        });

        if (!cred || !cred.response) { emitError('Passkey creation failed or was cancelled'); return; }

        // Verify + register on server
        const verifyRes = await fetch(config.authUrl + '/auth/register/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visitorId,
            credential: {
              id: cred.id,
              rawId: b64encode(cred.rawId),
              response: {
                attestationObject: b64encode(cred.response.attestationObject),
                clientDataJSON: b64encode(cred.response.clientDataJSON),
              },
              type: cred.type,
            },
          }),
        });
        if (!verifyRes.ok) {
          const err = await verifyRes.json().catch(() => ({}));
          throw new Error(err.error || 'Registration failed');
        }
        const data = await verifyRes.json();
        // Store partial — need Google step to complete
        sessionStorage.setItem('zene_passkey_address', data.address);
        sessionStorage.setItem('zene_passkey_token', data.token || '');
        // Derive salt from credential ID for Arweave page
        const saltInput = new TextEncoder().encode(cred.id + ':zene-salt-v1');
        const saltHash = await crypto.subtle.digest('SHA-256', saltInput);
        const saltB64 = btoa(String.fromCharCode(...new Uint8Array(saltHash)));
        sessionStorage.setItem('zene_passkey_salt', saltB64);
      }

      // Show Google step (step 2) — minimal modal
      injectStyles();
      this._showGoogleStep();
    },

    _showGoogleStep() {
      // Redirect to Arweave page for trustless Google auth
      // Salt + return URL stored in sessionStorage (survives redirect)
      const salt = sessionStorage.getItem('zene_passkey_salt') || 'default-salt';
      const returnUrl = window.location.href.split('#')[0];
      sessionStorage.setItem('zene_arweave_return', returnUrl);
      const arweaveUrl = ARWEAVE_SIGNIN_URL + '#salt=' + encodeURIComponent(salt) + '&returnUrl=' + encodeURIComponent(returnUrl);
      window.location.href = arweaveUrl;
    },

    async _registerHash(identityHash, address) {
      try {
        const res = await fetch(config.authUrl + '/auth/register/salted', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identityHash, address }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Registration failed');
        }
        const data = await res.json();
        completeSignIn(data.address || address, data.token || '');
      } catch (e) {
        console.error('[Zene] Registration failed:', e);
        // Fallback: still sign in with the address from passkey
        completeSignIn(address, '');
      }
    },

    async _testArweaveFlow() {
      // Full test: create passkey → derive salt → open Arweave popup
      try {
        injectStyles();
        const rpId = getRpId();
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rp: { id: rpId, name: 'Zene' },
            user: {
              id: crypto.getRandomValues(new Uint8Array(16)),
              name: 'zene-user-' + Date.now(),
              displayName: 'Zene User',
            },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
            authenticatorSelection: { authenticatorAttachment: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? 'platform' : 'cross-platform', residentKey: 'preferred', userVerification: 'required' },
          },
        });
        if (!cred) { emitError('Passkey creation cancelled'); return; }

        // Derive salt from credential ID
        const saltInput = new TextEncoder().encode(cred.id + ':zene-salt-v1');
        const saltHash = await crypto.subtle.digest('SHA-256', saltInput);
        const saltB64 = btoa(String.fromCharCode(...new Uint8Array(saltHash)));
        sessionStorage.setItem('zene_passkey_salt', saltB64);
        sessionStorage.setItem('zene_passkey_address', '0xTEST');

        // Now open Arweave popup
        this._showGoogleStep();
      } catch (e) {
        emitError(e.message);
      }
    },

    async _passkeyAuth() {
      const rpId = getRpId();
      // Get login challenge from auth server
      const optRes = await fetch(config.authUrl + '/auth/login/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rpId }),
      });
      if (!optRes.ok) throw new Error('Auth server unavailable');
      const opts = await optRes.json();

      const b64decode = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const b64encode = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      // Use credentials.get() — authenticates with existing passkey
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: b64decode(opts.challenge),
          rpId: rpId,
          userVerification: 'preferred',
          timeout: 60000,
        },
      });

      // Verify with auth server
      const verifyRes = await fetch(config.authUrl + '/auth/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: assertion.id,
          rawId: b64encode(assertion.rawId),
          response: {
            authenticatorData: b64encode(assertion.response.authenticatorData),
            clientDataJSON: b64encode(assertion.response.clientDataJSON),
            signature: b64encode(assertion.response.signature),
            userHandle: assertion.response.userHandle ? b64encode(assertion.response.userHandle) : null,
          },
          type: assertion.type,
        }),
      });
      if (!verifyRes.ok) {
        const err = await verifyRes.json().catch(() => ({}));
        throw new Error(err.error || 'Login failed');
      }
      const data = await verifyRes.json();
      completeSignIn(data.address, data.token);
    },

    _doPasskey() {
      showError('');

      // Can we run passkey on this origin?
      if (isSameOriginPasskey() && !isIframe) {
        // Same-origin: run WebAuthn directly in modal
        this._passkeyDirect();
      } else {
        // Cross-origin or iframe: open popup/redirect to auth server
        this._passkeyPopup();
      }
    },

    async _passkeyDirect() {
      try {
        showSpinner('Setting up passkey...');
        const visitorId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
        const rpId = getRpId();

        const regRes = await fetch(config.authUrl + '/auth/register/options', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
        });
        if (!regRes.ok) throw new Error('Failed to start passkey');
        const regOpts = await regRes.json();

        showSpinner('Touch ID / Face ID...');
        const b64decode = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        const b64encode = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));

        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: b64decode(regOpts.challenge),
            rp: { name: regOpts.rp.name, id: rpId },
            user: {
              id: b64decode(regOpts.user.id),
              name: regOpts.user.name,
              displayName: regOpts.user.displayName,
            },
            pubKeyCredParams: [
              { alg: -7, type: 'public-key' },
              { alg: -257, type: 'public-key' },
            ],
            authenticatorSelection: {
              userVerification: 'preferred',
              residentKey: 'preferred',
            },
            timeout: 60000,
            attestation: 'none',
          },
        });

        showSpinner('Registering on Avalanche...');
        const verifyRes = await fetch(config.authUrl + '/auth/register/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visitorId,
            id: cred.id,
            rawId: b64encode(cred.rawId),
            response: {
              attestationObject: b64encode(cred.response.attestationObject),
              clientDataJSON: b64encode(cred.response.clientDataJSON),
            },
            type: cred.type,
          }),
        });
        if (!verifyRes.ok) {
          const err = await verifyRes.json().catch(() => ({}));
          throw new Error(err.error || 'Registration failed');
        }
        const data = await verifyRes.json();
        // Step 1 done — store partial auth, unlock Google
        sessionStorage.setItem('zene_passkey_address', data.address);
        sessionStorage.setItem('zene_passkey_token', data.token || '');
        Zene._unlockGoogle(data.address);
      } catch (e) {
        if (e.name === 'NotAllowedError') {
          createOverlay();
          showError('Passkey cancelled');
        } else {
          createOverlay();
          showError(e.message || 'Passkey failed');
        }
        emitError(e.message);
      }
    },

    _passkeyPopup() {
      const url = getSigninUrl('passkey');
      listenForPopupResult();
      popupRef = openPopup(url);
      if (popupRef) Zene.close();
    },

    _unlockGoogle(address) {
      const s1 = document.getElementById('zene-step1');
      const pkBtn = document.getElementById('zene-pk-btn');
      const s2 = document.getElementById('zene-step2');
      const s2l = document.getElementById('zene-step2-label');
      const gBtn = document.getElementById('zene-g-btn');
      if (s1) { s1.textContent = '✓'; }
      if (pkBtn) { pkBtn.disabled = true; pkBtn.textContent = 'Passkey ✓ ' + address.slice(0,6) + '...'; pkBtn.style.opacity = '0.5'; }
      if (s2) { s2.style.background = '#00E5C7'; s2.style.color = '#0a0a14'; }
      if (s2l) { s2l.style.color = '#f0eef8'; }
      if (gBtn) { gBtn.disabled = false; gBtn.style.opacity = '1'; gBtn.style.cursor = 'pointer'; }
    },

    _doGoogleDirect() {
      // Google OAuth — no passkey check needed (called from unified flow)
      const redirect = encodeURIComponent(window.location.href.split('?')[0] + '?zene_callback=1');
      window.location.href = config.authUrl + '/auth/google/start?redirect=' + redirect;
    },

    _doGoogle() {
      showError('');
      // Check passkey was done first (legacy modal flow)
      const pkAddr = sessionStorage.getItem('zene_passkey_address');
      if (!pkAddr) {
        showError('Complete passkey first');
        return;
      }
      this._doGoogleDirect();
    },
  };

  // ============ Export ============

  if (typeof module !== 'undefined' && module.exports) module.exports = Zene;
  global.Zene = Zene;

})(typeof window !== 'undefined' ? window : this);
