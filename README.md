<div align="center">

<img src="public/brand/icon-192.png" width="72" height="72" alt="">

# Yours Wallet

**Send and receive BSV, manage tokens and collectibles, and connect to apps in Chrome.**

[Install](#install-the-extension) · [Create a wallet](#create-a-wallet) · [Import keys](#import-keys) · [Developers](#build-with-yours)

[![Meet Yours. A one-minute launch film about managing Bitcoin SV and collectibles in Chrome.](docs/trailer/Yours-Wallet.png)](https://raw.githubusercontent.com/vincemedia/yours-wallet-browser-extension/ux-refresh/docs/trailer/Yours-Wallet.mp4)

**[Download the launch film (MP4, 42 MB)](https://raw.githubusercontent.com/vincemedia/yours-wallet-browser-extension/ux-refresh/docs/trailer/Yours-Wallet.mp4)** · [English captions](docs/trailer/Yours-Wallet.en.srt) · [Setup walkthrough](docs/ux-refresh.md)

</div>

## Explore the wallet

A fresh install opens in **Demo**. Try the controls with sample balances and collectibles before you create an account. Choose **Set up wallet** when you’re ready. Leaving Demo clears the sample session.

- **Cash** shows your BSV, BSV-21 tokens and MNEE. Choose **Send** to make a payment or **Receive** to display your address and QR code.
- **Collection** opens as an album. Search by name, set or outpoint, organize items into folders or transfer several together.
- **Decks** is the tab with your account name. Preview the last artwork loaded for each account, then choose **Switch** to use a different one.
- **Catalog** shows public 1Sat Ordinals listings and completed sales on Mainnet. You can [cancel an existing listing](docs/ordlock-listing-disable.md) in Collection. New listings are disabled.
- **Apps** replaces Demo’s **Community** tab in the live wallet. Review connected sites, revoke permissions or open tools such as the transaction decoder.

Use the toolbar popup for a quick payment. Under **Wallet view**, choose **Open wallet in a tab** or, where available, **Open in side panel**.

## Install the extension

To try the version in the film, **sideload [`ux-refresh`](https://github.com/vincemedia/yours-wallet-browser-extension/tree/ux-refresh)** in a desktop browser. This means loading the extension from a folder on your computer. The [Chrome Web Store listing](https://chromewebstore.google.com/detail/yours-wallet/mlbnicldlpdimbjdcncnklfempedeipj) is for the [upstream Yours Wallet](https://github.com/yours-org/yours-wallet).

### 1. Build the extension

Install [Git](https://git-scm.com/downloads), [Node.js 24.22.1](https://nodejs.org/dist/v24.22.1/) and [Bun 1.2.10](https://github.com/oven-sh/bun/releases/tag/bun-v1.2.10). Open a terminal in a folder you plan to keep and run the following commands.

```sh
git clone --branch ux-refresh --single-branch https://github.com/vincemedia/yours-wallet-browser-extension.git
cd yours-wallet-browser-extension
bun install --frozen-lockfile
bun run build
bun run verify:build
```

Wait for **`build/ verified`**. The folder to load is **`yours-wallet-browser-extension/build/`**. It contains `manifest.json`, `background.js` and `index.html` together. GitHub’s **Download ZIP** contains source code and still requires a build.

### 2. Open your browser’s extensions page

Use a separate browser profile to avoid duplicate prompts from another copy of Yours. Copy the address for your browser into the address bar and press Enter.

| Desktop browser                                                                                                     | Address                |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| [Google Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world) or Chromium          | `chrome://extensions`  |
| [Microsoft Edge](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) | `edge://extensions`    |
| [Brave](https://brave.com/learn/using-chrome-extensions-in-brave/)                                                  | `brave://extensions`   |
| [Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/)                                    | `vivaldi://extensions` |
| [Opera](https://help.opera.com/en/extensions/testing/)                                                              | `opera:extensions`     |

### 3. Load Yours and check that it works

1. Turn on **Developer mode**. Choose **Load unpacked** (in Opera, **Load unpacked extension**).
2. Select the **`build/` folder** itself. Avoid choosing the repository root or the `public/` folder. If the browser reports a missing manifest, check that you selected the folder containing all three files above.
3. Find **Yours Wallet** on the extensions page and make sure it’s enabled. Open it from the browser’s extensions menu. Pin it to the toolbar if you like.
4. A fresh install opens in **Demo** with sample data. Try **Cash** or **Collection**, then choose **Set up wallet** to [create a wallet](#create-a-wallet) or [import keys](#import-keys).

We checked Demo and the setup screen in Chrome for Testing, Brave and Vivaldi. The instructions for Edge, Opera and standalone Chromium are untested. Browser features such as the side panel can vary.

**Updating an unpacked copy** — Keep the folder in place. From the repository directory, run `git pull --ff-only`, then repeat the three Bun commands above. After verification, click **Reload** on the existing Yours Wallet entry and refresh any connected tabs.

**Mainnet is the default.** The tour uses disposable Testnet accounts. For an existing wallet, match its original network.

## Create a wallet

1. From Demo, choose **Set up wallet → Create New Wallet**. Set and confirm a password of at least eight characters.
2. Check the network and choose **Generate Seed**.
3. Write down all 12 recovery words in order and store them privately. Once you’ve saved them, choose **Next → Enter**.

## Import keys

1. From Demo, choose **Set up wallet → Restore Wallet → Restore with private key**.
2. Enter both the **Pay** and **Ord** private keys in Wallet Import Format (WIF). Include the **Identity** WIF if you have one. Choose **Next**.
3. Set and confirm your password, match the original wallet’s network and choose **Finish → Enter**.

**Have recovery words instead?** Under **Restore Wallet**, choose the wallet that created them. For a Yours phrase, choose **Yours**. See the [restore options](docs/ux-refresh.md#other-backups) for 1Sat JSON, master backups and USB keys.

Keep recovery words and private keys out of screenshots, messages and issue reports. After setup, review **Settings → Wallet Backup** for key exports and transaction history storage.

## Build with Yours

Yours is an open-source, non-custodial wallet built on BRC-100. Apps can request permission to connect, sign messages and send payments. Users can publish a BAP identity and sync transaction history across devices through a remote storage provider.

[Provider API](docs/provider-api.md) · [Run a storage provider](docs/remote-storage-provider.md) · [Test the extension](docs/ux-refresh.md#verification) · [Verify a release](docs/releasing.md)

[Contributing](CONTRIBUTING.md) · [Working with coding agents](docs/contributing-with-agents.md) · [Upstream issues](https://github.com/yours-org/yours-wallet/issues) · [@yoursxbt](https://x.com/yoursxbt) · [Discord](https://discord.gg/qHs6hTkmsf) · [MIT license](LICENSE.md)
