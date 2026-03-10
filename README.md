# Zene SDK

**Sign in with Zene** — decentralized identity for any app.

One script tag. Passkey + Google auth. Identity on Avalanche. No seed phrases, no extensions.

## Quick Start

```html
<script src="https://zene.network/sdk/zene-sdk.js"></script>
<script>
  Zene.init({
    appName: 'My App',
    onSignIn: (user) => {
      console.log('Signed in:', user.address);
      // user.address = on-chain identity (Avalanche)
    }
  });
</script>

<button onclick="Zene.signIn()">Sign in with Zene</button>
```

## How It Works

1. User clicks "Sign in with Zene"
2. Creates a passkey (Face ID / Touch ID / security key)
3. Google verification via immutable Arweave-hosted page
4. Identity hash registered on Avalanche (ZeneRegistry contract)
5. App receives the user's on-chain address

**No server sees both factors.** The passkey stays on the device, Google auth happens on an immutable Arweave page. The identity hash is computed client-side.

## Installation

### Script tag (recommended)
```html
<script src="https://zene.network/sdk/zene-sdk.js"></script>
```

### npm
```bash
npm install zene-sdk
```

### CDN (jsDelivr)
```html
<script src="https://cdn.jsdelivr.net/gh/zene-network/zene-sdk/dist/zene-sdk.js"></script>
```

## API

### `Zene.init(config)`

Initialize the SDK.

```js
Zene.init({
  appName: 'My App',           // Shown during sign-in
  authUrl: 'https://zene.network', // Auth server (default)
  telegramBot: 'my_bot',      // Optional: bot username for TG return
  onSignIn: (user) => {},     // Called on successful sign-in
  onSignOut: () => {},         // Called on sign-out
});
```

### `Zene.signIn()`

Start the sign-in flow. Handles everything — passkey creation, Google verification, on-chain registration.

```js
document.getElementById('btn').onclick = () => Zene.signIn();
```

### `Zene.signOut()`

Sign out and clear session.

### `Zene.getUser()`

Returns the current user or `null`.

```js
const user = Zene.getUser();
// { address: '0x...', signedIn: true }
```

### `Zene.isSignedIn()`

Returns `true` if user is signed in.

## Token Gating Example

```js
Zene.init({
  appName: 'My Gated App',
  onSignIn: async (user) => {
    // Check if user holds a specific NFT
    const res = await fetch(`/api/check-access?address=${user.address}`);
    const { hasAccess } = await res.json();
    if (hasAccess) {
      document.getElementById('content').style.display = 'block';
    }
  }
});
```

## Telegram Mini App

Works in Telegram Mini Apps. The SDK auto-detects the Telegram WebView and opens the sign-in flow in the system browser (required for passkeys).

```js
Zene.init({
  appName: 'My TG App',
  telegramBot: 'my_bot',  // Returns user to bot after sign-in
  onSignIn: (user) => { /* ... */ }
});
```

## Architecture

- **Passkey** — WebAuthn credential, stays on device. RP ID = `zene.network`
- **Google** — Verified on immutable Arweave page (no server involvement)
- **Identity hash** — `keccak256(salt + googleSub)`, registered on ZeneRegistry (Avalanche Fuji)
- **Salt** — Derived from passkey credential ID via SHA-256

Two factors, zero trust in any single server.

## Contracts

- **ZeneRegistry**: `0x8C44d507C71Fa29E7eD15Ac36678F247ad5516CF` (Avalanche Fuji)
- **ZenePass (ERC-721)**: `0xd89EF63dAa36D8063f54fA32107E4B19aF1617f6` (Avalanche Fuji)

## Links

- Website: [zene.network](https://zene.network)
- Docs: [docs.zene.network](https://docs.zene.network)
- Demo: [zene.network/demo](https://zene.network/demo)

## License

MIT
