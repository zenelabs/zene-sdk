# AGENTS.md — Zene SDK Integration Guide for AI Agents

## What is Zene?

Decentralized identity. Users sign in with passkey (Face ID) + Google. Identity hash stored on Avalanche. No MetaMask, no seed phrases. One SDK, any app.

## Add Zene to any HTML page

### 1. Add the script tag
```html
<script src="https://zene.network/sdk/zene-sdk.js"></script>
```

### 2. Initialize
```html
<script>
Zene.init({
  appName: 'My App',
  onSignIn: function(user) {
    // user.address — on-chain address (Avalanche)
    // user.signedIn — boolean
    console.log('Signed in:', user.address);
  },
  onSignOut: function() {
    console.log('Signed out');
  }
});
</script>
```

### 3. Add a sign-in button
```html
<button onclick="Zene.signIn()">Sign in with Zene</button>
```

That's it. Three steps.

## API Reference

| Method | Returns | Description |
|--------|---------|-------------|
| `Zene.init(config)` | void | Initialize SDK with config |
| `Zene.signIn()` | void | Start sign-in flow |
| `Zene.signOut()` | void | Sign out, clear session |
| `Zene.getUser()` | `{address, signedIn}` or `null` | Get current user |
| `Zene.isSignedIn()` | boolean | Check if signed in |

### Config options
```js
{
  appName: 'string',              // Required. Shown during sign-in
  authUrl: 'https://zene.network', // Optional. Default auth server
  telegramBot: 'bot_username',    // Optional. For Telegram Mini Apps
  onSignIn: function(user) {},    // Called on sign-in
  onSignOut: function() {}        // Called on sign-out
}
```

## Token Gating Pattern

### Client-side (simple)
```html
<div id="gated" style="display:none">
  <h1>Premium Content</h1>
  <p>Only visible to ZenePass holders.</p>
</div>
<div id="gate">
  <p>Sign in to access this content.</p>
  <button onclick="Zene.signIn()">Sign in with Zene</button>
</div>

<script src="https://zene.network/sdk/zene-sdk.js"></script>
<script>
Zene.init({
  appName: 'Gated App',
  onSignIn: async function(user) {
    // Check NFT ownership on-chain
    const res = await fetch('https://api.avax-test.network/ext/bc/C/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'eth_call',
        params: [{
          to: '0xd89EF63dAa36D8063f54fA32107E4B19aF1617f6',
          data: '0x70a08231000000000000000000000000' + user.address.slice(2)
        }, 'latest']
      })
    });
    const { result } = await res.json();
    const balance = parseInt(result, 16);
    if (balance > 0) {
      document.getElementById('gate').style.display = 'none';
      document.getElementById('gated').style.display = 'block';
    } else {
      alert('You need a ZenePass NFT to access this content.');
    }
  }
});
</script>
```

### Server-side (Express)
```js
const express = require('express');
const app = express();

// Serve the SDK
app.get('/', (req, res) => {
  res.send(`
    <script src="https://zene.network/sdk/zene-sdk.js"></script>
    <script>
      Zene.init({
        appName: 'My Server App',
        onSignIn: (user) => {
          window.location.href = '/dashboard?address=' + user.address;
        }
      });
    </script>
    <button onclick="Zene.signIn()">Sign in with Zene</button>
  `);
});

// Protected route — verify on-chain
app.get('/dashboard', async (req, res) => {
  const address = req.query.address;
  if (!address) return res.redirect('/');

  // Verify identity exists on ZeneRegistry
  const rpcRes = await fetch('https://api.avax-test.network/ext/bc/C/rpc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'eth_call',
      params: [{
        to: '0x8C44d507C71Fa29E7eD15Ac36678F247ad5516CF',
        data: '0x5c23bdf5' + address.slice(2).padStart(64, '0')
      }, 'latest']
    })
  });
  const { result } = await rpcRes.json();
  const resolved = '0x' + result.slice(26);
  if (resolved === '0x' + '0'.repeat(40)) return res.send('Not registered on Zene');

  res.send('<h1>Welcome, ' + address.slice(0,8) + '!</h1><p>Your on-chain identity is verified.</p>');
});

app.listen(3000);
```

## Contracts (Avalanche Fuji Testnet)

### ZeneRegistry
- Address: `0x8C44d507C71Fa29E7eD15Ac36678F247ad5516CF`
- `resolve(bytes32 hash)` → returns registered address
- `isRegistered(bytes32 hash)` → returns bool
- Selector for `resolve`: `0x5c23bdf5`

### ZenePass (ERC-721)
- Address: `0xd89EF63dAa36D8063f54fA32107E4B19aF1617f6`
- Standard ERC-721 — use `balanceOf(address)` to check ownership
- Selector for `balanceOf`: `0x70a08231`

## RPC Endpoint
```
https://api.avax-test.network/ext/bc/C/rpc
```

## Telegram Mini App

For Telegram bots with Mini Apps, add `telegramBot` to config. The SDK auto-detects Telegram WebView and opens sign-in in the system browser (required for passkeys).

```js
Zene.init({
  appName: 'My TG App',
  telegramBot: 'my_bot_username',
  onSignIn: (user) => { /* user signed in */ }
});
```

## Important Notes

- RP ID for passkeys is `zene.network` — do not change this
- SDK auto-handles passkey creation, Google verification, and on-chain registration
- The Google step happens on an immutable Arweave page — no server sees the Google identity
- Identity hash = `keccak256(salt + googleSub)` — computed client-side
- Session persists in `sessionStorage` — survives page reloads but not tab close
- `Zene.signIn()` is async but uses callbacks via `onSignIn`, not promises
- Works in all modern browsers (Chrome, Safari, Firefox) and Telegram Mini Apps

## File Structure

```
zene-sdk/
├── dist/
│   └── zene-sdk.js    # The SDK (single file, no dependencies)
├── package.json
├── README.md          # Human documentation
└── AGENTS.md          # This file
```
