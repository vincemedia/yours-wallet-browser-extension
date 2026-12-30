# Yours Wallet walkthrough

[Watch the setup tutorial](https://raw.githubusercontent.com/vincemedia/yours-wallet-browser-extension/ux-refresh/docs/images/wallet-tour.mp4) · [Silent walkthrough](images/wallet-tour.gif) · [Install in Chrome](../README.md#install-the-extension)

Follow along to create a wallet or import existing keys. The first section uses sample data. The two setup examples use separate, unfunded Testnet accounts.

## 0:00 · Explore the main views

Demo opens on **Collection**. Turn the pages of your album or open **Catalog** to browse the market. In **Cash**, check balances and locate **Send** and **Receive**. The tab with your account name opens **Decks**. Choose a row to preview its deck. Only **Switch** changes the active wallet here.

On a fresh install, **Set up wallet** closes Demo and brings you to the two choices below. Choose the one that matches what you have. If you already have an unlocked wallet, choose **Switch decks → Restore wallet** to add an existing account.

<table>
<tr>
<th width="50%">Choose a setup path</th>
<th width="50%">Create a wallet</th>
</tr>
<tr>
<td align="center"><a href="images/setup.png"><img src="images/setup.png" width="280" alt="Setup screen with options to create, restore or try the demo."></a></td>
<td align="center"><a href="images/create-wallet.png"><img src="images/create-wallet.png" width="280" alt="Create password screen with the network selector and wallet creation button. Testnet is selected for this example."></a></td>
</tr>
</table>

## 0:17 · Create a new wallet

1. Choose **Create a wallet**. You can give the account a name to recognize it later in Decks.
2. Enter the same password twice, using at least eight characters. Mainnet is selected by default. Switch to **Testnet** to follow the example.
3. Choose **Create and back up**. Write down all 12 recovery words in the order shown. Keep the copy private. The video masks the words.
4. Choose **Next**. When **Wallet Ready!** appears, choose **Enter**.

## 0:32 · Import existing private keys

Start here if you already have WIF keys. You can go directly from the setup screen to **Restore a wallet**.

<table>
<tr>
<th width="50%">Choose the backup type</th>
<th width="50%">Enter your keys</th>
</tr>
<tr>
<td align="center"><a href="images/restore-wallet.png"><img src="images/restore-wallet.png" width="280" alt="Restore a wallet lists wallet providers and Restore with private key."></a></td>
<td align="center"><a href="images/import-keys.png"><img src="images/import-keys.png" width="280" alt="Empty Pay, Ord and Identity WIF fields with Next and Upload 1Sat JSON buttons."></a></td>
</tr>
</table>

1. Choose **Restore a wallet → Restore with private key**. Stop screen sharing and recording before entering any keys. The latest source build masks these fields.
2. Enter your payment key in **Pay WIF private key** and your ordinals key in **Ord WIF private key**. Both are required. If your backup includes an **Identity** key, enter it too.
3. Choose **Next**. Set and confirm a password of at least eight characters. Select the network the wallet originally used.
4. Choose **Finish**. When **Wallet Imported!** appears, choose **Enter**.

### Other backups

- **Recovery words** — Choose the original wallet under **Restore a wallet**. For Yours, choose **Yours**, enter the words in order and choose **Check addresses**. Set your password, check the network and choose **Finish → Enter**.
- **1Sat JSON** — Choose **Restore with private key → Upload 1Sat JSON**. The file must contain Pay and Ord keys. If it contains a seed phrase, use the recovery words flow instead.
- **Master backup** — Choose **Restore from master backup** and follow the file prompts.
- **USB key** — Choose **Restore from USB key** on a supported device. See the [USB key guide](usb-key-security.md).

## 0:52 · Manage apps and backups

Open **Apps → Connected apps** to review permissions. Choose the gear to open **Settings → Back up this wallet**. You’ll find remote storage, master backup and key export options there.

To revisit Demo from an unlocked wallet, open the tab with your account name and choose **Try the demo**. Choose **Back to wallet** when you’re done.

## Use the popup or side panel

The toolbar opens a popup by default. Choose **Wallet view → Open in side panel** to keep the wallet beside the current tab. Chrome remembers the choice for that window until you choose **Switch to popup** or close the window. **Open wallet in a tab** is available from both views. Each view starts a new session. Unsaved forms and Demo progress stay in the original view.

## How Demo works

Chrome loads `demo.html` in a manifest sandbox. Its in-memory state, sample backup words, balances, activity and trades are discarded when the iframe closes. Demo QR codes are for demonstration only. Local demo links open a fresh session in the same Chrome profile. Use the downloadable showcase card for sharing elsewhere. External sites have copyable links because the sandbox cannot open tabs. To print a card or binder, save the self-contained HTML sheet, open it in a browser and choose Print. Demo backup sheets contain sample data only. The parent owns the exit control. The sandbox has no extension storage access or signing bridge.

## Wallet behavior

- New, imported and restored accounts default to Mainnet. Select Testnet for testing. Choose the correct network before continuing. Existing accounts keep their network and key derivation.
- Unlock opens Collection on both networks, or Cash when ordinals are disabled. Browsing and refreshing Collection leave listings untouched. Confirm **Cancel Listing** to recover a listed item. [Sweep and send-all recovery](ordlock-listing-disable.md) leave listings active. New listings remain disabled.
- Collection searches successive pages of 50 outputs. You can pause the search or load one page at a time. Album displays supported image types. Grid and List include other outputs. Use **Select collectibles** to organize or transfer items. Folder membership and deck finishes are local to the device and scoped by network and identity.
- Open the active deck tab and choose a deck to preview it. **Switch** changes the active account and returns to Decks. Other open windows refresh automatically. Finish any edits first. When the view switcher detects unsaved input, choose the same destination again to discard it. It does not copy sensitive entries to the next window. Check the deck before entering a new payment.
- After unlock, Decks can show the last successful Collection load offline. Public image records and up to 12 MiB of encoded 160-pixel thumbnails per account and network are encrypted in IndexedDB. Previewing a deck reads its local snapshot. Missing thumbnails use a placeholder. Images over 4 MiB or unavailable to the browser may be skipped. Opening Collection refreshes the cache after a password or USB key change. Removing a deck deletes its preview.
- Catalog sends search terms to the public GorillaPool index and pages through public 1Sat mainnet listings and completed sales in read-only mode on either network. Apps opens the wallet's integrations and permissions. Packs, community conversations, swaps and the simulated marketplace are in Demo.
- For BSV in Cash, choose **Check fee** to prepare a transaction. Compare the recipient, network fee, any service fee and total debit before choosing **Send**. MAX leaves listings active. Cancel releases the prepared action.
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

## Preview 2 verification and trust

The packaged Chromium build passed the view, disposable Testnet recovery and demo state and parity checks. All 95 unit tests passed. The Cash payment test used synthetic outputs and cancelled before signature. Verify funded recovery, settlement, USB keys and other browsers separately before a production release. The production dependency scan found no known vulnerabilities in this lockfile. Independent review is still needed.

This is a user-controlled wallet. The installed extension and code served by a connected site can exercise the permissions you grant. Limit grouped permissions and revoke access when you stop using a site. Storage and indexing services can associate queries, omit or delay results and affect availability. The balance view itself gives them no spending authorization. The Cash review depends on the wallet SDK’s transaction and spend metadata. If the total cannot be verified, the review stops.

Treat submitted payments as pending. For a zero-confirmation decision require at least `SEEN_ON_NETWORK` with no known competing transaction. This is a risk threshold, not a guarantee of settlement. It does not account for miner collusion.
