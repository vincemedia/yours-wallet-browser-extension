# Collector interface

Load the unpacked `build` directory in Chrome. Use a separate profile and disposable testnet accounts for testing. The toolbar opens a popup by default. Choose **Wallet view → Open in side panel** to keep the wallet beside the current tab. Chrome remembers the choice for that window until you choose **Switch to popup** or close the window. **Open wallet in a tab** remains available from both views. Each view starts a new screen session. Unsaved forms and Demo progress stay in the original view.

## First run and Demo

A fresh installation opens a labelled Demo with sample holdings. **Set up wallet** discards the session and opens the wallet setup screen. **Try the demo** starts over, including the three unopened packs. An unlocked wallet can open Demo from the active deck tab and return with **Back to wallet**.

Chrome loads `demo.html` in a manifest sandbox. Its in-memory state, sample backup words, balances, activity and trades are discarded when the iframe closes. Demo QR codes are for demonstration only. Local demo links open a fresh session in the same Chrome profile. Use the downloadable showcase card for sharing elsewhere. External sites have copyable links because the sandbox cannot open tabs. To print a card or binder, save the self-contained HTML sheet, open it in a browser and choose Print. Demo backup sheets contain sample data only. The parent owns the exit control. The sandbox has no extension storage access or signing bridge.

## Wallet behavior

- New, imported and restored accounts default to Mainnet. Select Testnet for testing. Choose the correct network before continuing. Existing accounts keep their network and key derivation.
- Unlock opens Collection on both networks, or Cash when ordinals are disabled. Browsing and refreshing Collection leave listings untouched. Confirm **Cancel Listing** to recover a listed item. [Sweep and send-all recovery](ordlock-listing-disable.md) can still automatically cancel listings. New listings remain disabled.
- Collection searches loaded outputs. Use **Load more** for the next 50. Album displays supported image types. Grid and List include other outputs. Use **Select collectibles** to organize or transfer items. Folder membership and deck finishes are local to the device and scoped by network and identity.
- Open the active deck tab and choose a deck to preview it. **Switch** changes the active account and returns to Decks. Reload any other open view after switching.
- After unlock, Decks can show the last successful Collection load offline. Up to 200 public image records and 160-pixel thumbnails per account and network are encrypted in IndexedDB. Previewing a deck reads its local snapshot. Missing thumbnails use a placeholder. Images over 4 MiB or unavailable to the browser may be skipped. Opening Collection refreshes the cache after a password or USB key change. Removing a deck deletes its preview.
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
bun run test:views
bun run test:collectors
bun run test:collectors --narrow
bun run test:demo-parity
bun run test:demo-state
bun run test:recovery
```

The view test checks native popup and panel switching across two windows, Mainnet selection, offline retries, market browsing, stale views, recipient validation and edited MAX amounts. It uses synthetic holdings and stops at payment review. The recovery test creates a disposable Testnet wallet and restores it in a second temporary profile. It checks the recovered identity, wrong password handling, lock and unlock. Keep this wallet unfunded. The Demo walkthrough needs Puppeteer's Chrome for Testing. It uses a temporary browser profile and checks sandbox isolation, keyboard focus, card inspection, pack opening, reset and the demo routes. The Demo state test checks scanner claims, folder isolation, amount precision and navigation after a simulated send. It never needs a seed phrase or funded wallet.

Before distribution, additionally exercise funded transfers and delisting on testnet, master backup and WIF recovery, USB workflows, provider prompts and multi-window locking.
