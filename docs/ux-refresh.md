# Collector interface

Load the unpacked `build` directory in Chrome. Use a separate profile and disposable testnet accounts for testing. The extension supports the toolbar popup and a taller view opened with **Open wallet in a tab**.

## First run and Demo

A fresh installation opens a labelled Demo with sample holdings. **Set up wallet** discards the session and opens the wallet setup screen. **Try the demo** starts over, including the three unopened packs. An unlocked wallet can open Demo from the active deck tab and return with **Back to wallet**.

Chrome loads `demo.html` in a manifest sandbox. Its in-memory state, sample backup words, balances, activity and trades are discarded when the iframe closes. Demo QR codes are for demonstration only. Local demo links open a fresh session in the same Chrome profile. Use the downloadable showcase card for sharing elsewhere. The parent owns the exit control. The sandbox has no extension storage access or signing bridge.

## Wallet behavior

- Creating, importing and restoring accounts defaults to testnet. Choose the correct network before continuing. Existing accounts keep their network and key derivation.
- Testnet opens Collection when ordinals are enabled. Mainnet opens Cash because opening Collection runs the extension's [existing OrdLock recovery](ordlock-listing-disable.md). It can automatically cancel wallet-owned listings. Creating new listings stays disabled.
- Collection searches loaded outputs. Use **Load more** for the next 50. Album displays supported image types. Grid and List include other outputs. Use **Select collectibles** to organize or transfer items. Folder membership and deck finishes are local to the device and scoped by network and identity.
- Open the active deck tab and choose a deck to preview it. **Switch** changes the active account. Artwork previews use up to 200 image references from the last successful Collection load in this browser session. Cached balances and previews may be stale. Reload any other open view after switching.
- Catalog displays public 1Sat mainnet listings and completed sales in read-only mode on either network. Apps opens the wallet's integrations and permissions. Packs, community conversations, swaps and the simulated marketplace are in Demo.
- Cash uses the wallet service for balances and receive addresses. If the exchange rate is unavailable, the balance is displayed in BSV. Retry failed balance or address requests after reconnecting.

## Verification

Use the Node version in `.nvmrc` and Bun.

```sh
bun install --frozen-lockfile
bun run format:check
bun run typecheck
bun run test
bun run build
bun run verify:build
bun run test:collectors
```

The Chrome walkthrough needs Puppeteer's Chrome for Testing. It uses a temporary browser profile and checks sandbox isolation, keyboard focus, card inspection, pack opening, reset and the demo routes. It never needs a seed phrase or funded wallet.

Before distribution, additionally exercise funded transfers and delisting on testnet, recovery from disposable backups, USB workflows, provider prompts and multi-window locking.
