# A first look at Yours Wallet

## Open your first pack

Flexfolio starts with **127 collectibles and three unopened packs**. Here’s what happens when you open one in Demo.

<table>
<tr>
<th width="50%">Tear the wrapper</th>
<th width="50%">Inspect the card</th>
</tr>
<tr>
<td align="center"><a href="images/open-a-pack.gif"><img src="images/open-a-pack.gif" width="280" alt="Five-second Demo recording of a sealed pack opening to reveal Twetch number 58."></a></td>
<td align="center"><a href="images/twetch-58.png"><img src="images/twetch-58.png" width="280" alt="The Twetch number 58 detail screen reads In your collection and Held by You."></a></td>
</tr>
</table>

[Load the extension in Chrome](../README.md#try-the-demo-in-chrome), then follow along in **Demo**. If you already have an unlocked wallet, open the tab with your account name and choose **Try the demo**.

1. Choose **Collection** in the bottom bar. The **3 packs** row sits above the album.
2. Choose **3 packs** and then **Tear it open**. The first pack reveals **Twetch #58**.
3. Choose **Inspect**. The card now says **Held by You**. Return to **Collection** to find 128 collectibles and two unopened packs.

The cards, prices and trades in this example are simulated. To reset a fresh install’s Demo, choose **Set up wallet** and then **Try the demo**. If you opened Demo from an existing account, choose **Back to wallet**.

## Use the popup or side panel

The toolbar opens a popup by default. Choose **Wallet view → Open in side panel** to keep the wallet beside the current tab. Chrome remembers the choice for that window until you choose **Switch to popup** or close the window. **Open wallet in a tab** is available from both views. Each view starts a new session. Unsaved forms and Demo progress stay in the original view.

## How Demo works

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

Use the versions in [`.nvmrc`](../.nvmrc) and [`.bun-version`](../.bun-version). For manual tests, use a separate Chrome profile and disposable Testnet accounts. After changing code, run `bun run build` and reload the extension in `chrome://extensions`.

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
