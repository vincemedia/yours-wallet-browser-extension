<div align="center">

<img src="public/brand/icon-192.png" width="72" height="72" alt="">

# Yours Wallet

**Send and receive BSV, manage tokens and collectibles, and connect to apps in Chrome.**

**[Download preview ZIP](https://github.com/vincemedia/yours-wallet-browser-extension/releases/download/v5.1.1-ux.3/pw-v5.1.1-ux.3.zip)** · [Install](#install-the-extension) · [Create a wallet](#create-a-wallet) · [Import keys](#import-keys) · [Developers](#build-with-yours)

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

To share feedback, open **Settings → Help → Rate this app**. Yours may also ask once after a successful payment or wallet import. Your answer stays private. You decide whether to post a review on the Chrome Web Store.

## Install the extension

Try the latest preview on a desktop browser. You can load this fork’s **[UX refresh preview](https://github.com/vincemedia/yours-wallet-browser-extension/releases/tag/v5.1.1-ux.3)** from a folder without a terminal. The [Chrome Web Store listing](https://chromewebstore.google.com/detail/yours-wallet/mlbnicldlpdimbjdcncnklfempedeipj) is for [upstream Yours Wallet](https://github.com/yours-org/yours-wallet).

**Start in Demo.** For setup tests, use a disposable wallet and select **Testnet**. Mainnet is the default. Keep real funds and recovery keys out of this preview.

### 1. Download and extract the ZIP

**[Download pw-v5.1.1-ux.3.zip (55 MiB)](https://github.com/vincemedia/yours-wallet-browser-extension/releases/download/v5.1.1-ux.3/pw-v5.1.1-ux.3.zip)**. Skip GitHub’s **Code → Download ZIP** and **Source code** links. Those archives require a build.

<details>
<summary>Optional · Verify the ZIP before extracting it</summary>

This preview was built locally from [the tagged source](https://github.com/vincemedia/yours-wallet-browser-extension/tree/v5.1.1-ux.3). Two clean builds produced identical ZIPs. GitHub Actions did not attest this preview.

In the folder containing the ZIP, run the command for your system. Compare the result with the [published SHA-256 checksum](https://github.com/vincemedia/yours-wallet-browser-extension/releases/download/v5.1.1-ux.3/pw-v5.1.1-ux.3.zip.sha256). Uppercase and lowercase letters are equivalent. If the values differ, discard the ZIP.

```text
afb23ea5d5218c0995547df07bc36cfb494741b2dd4574e593babd25b23f441f
```

| System             | Command                                                      |
| ------------------ | ------------------------------------------------------------ |
| Windows PowerShell | `(Get-FileHash .\pw-v5.1.1-ux.3.zip -Algorithm SHA256).Hash` |
| macOS              | `shasum -a 256 pw-v5.1.1-ux.3.zip`                           |
| Linux              | `sha256sum pw-v5.1.1-ux.3.zip`                               |

</details>

**Extract the ZIP.** On Windows, right-click and choose **Extract All**. On macOS, double-click the ZIP. On Linux, use your archive manager’s **Extract** option.

Move the extracted **`build`** folder somewhere you’ll keep it. Open it and check that `manifest.json`, `background.js` and `index.html` are together. Your browser will load Yours from this folder each time it starts.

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
2. Select the **`build` folder** itself. If you see “Manifest file is missing or unreadable,” open the extracted folder one level deeper and select the folder containing `manifest.json`.
3. Find **Yours Wallet** on the extensions page and make sure it’s enabled. Open it from the browser’s extensions menu. Pin it to the toolbar if you like.
4. A fresh install opens in **Demo** with sample data. Try **Cash** or **Collection**, then choose **Set up wallet** to [create a wallet](#create-a-wallet) or [import keys](#import-keys).

We checked Demo and the setup screen in Chrome for Testing, Brave and Vivaldi. The instructions for Edge, Opera and standalone Chromium are untested. Browser features such as the side panel can vary.

### Update an unpacked copy

Back up any wallet you want to keep first. Download and extract the new preview, then replace the old `build` folder’s contents at the same path. On the extensions page, choose **Reload** on the existing Yours Wallet entry and refresh connected tabs. Removing the extension can erase its local data.

<details>
<summary>Developers · Build from source instead</summary>

Install [Git](https://git-scm.com/downloads), [Node.js 24.22.1](https://nodejs.org/dist/v24.22.1/) and [Bun 1.2.10](https://github.com/oven-sh/bun/releases/tag/bun-v1.2.10). Open a terminal in a folder you plan to keep and run the following commands.

```sh
git clone --branch ux-refresh --single-branch https://github.com/vincemedia/yours-wallet-browser-extension.git
cd yours-wallet-browser-extension
bun install --frozen-lockfile
bun run build
bun run verify:build
```

Wait for **`build/ verified`**, then follow steps 2 and 3 above with **`yours-wallet-browser-extension/build/`**. For the exact preview source, replace `ux-refresh` in the clone command with `v5.1.1-ux.3`.

To update a checkout of `ux-refresh`, run `git pull --ff-only` from the repository directory, repeat the three Bun commands and reload the extension.

</details>

## Create a wallet

1. From Demo, choose **Set up wallet → Create a wallet**. Set and confirm a password of at least eight characters.
2. Select **Testnet** for the preview and choose **Create and back up**.
3. Write down all 12 recovery words in order and store them privately. Once you’ve saved them, choose **Next → Enter**.

## Import keys

1. From Demo, choose **Set up wallet → Restore a wallet → Restore with private key**.
2. Enter both the **Pay** and **Ord** private keys in Wallet Import Format (WIF). Include the **Identity** WIF if you have one. Choose **Next**.
3. Set and confirm your password, match the original wallet’s network and choose **Finish → Enter**.

### Restore a recovery phrase

On the latest `ux-refresh` build, choose **Set up wallet → Restore a wallet** and select the wallet that created your phrase. For Yours or Panda, choose **Yours**. Enter the words in order, or paste or open a Yours JSON backup that includes the phrase. Keep the original file if you used custom paths.

Choose **Check addresses**, select the original network and compare the payment, ordinal and signing addresses with your original wallet. If they differ, go back and check the wallet type and paths. Once they match, set your password and choose **Finish → Enter**. Open **Collection** and let 1Sat finish syncing. Phrase import leaves the old legacy payment address untouched.

On [Yours mobile](https://github.com/vincemedia/yours-wallet-expo/blob/main/docs/yours-wallet.md#extension-compatibility), choose **Import from Yours extension** for those same words. For words created on mobile, choose **Yours mobile** in the extension. Enter **0** for the original deck or an independent phrase. For a deck sharing its phrase, use its original index, regardless of display order. Check the signing address before continuing. This restores the identity. Mobile balances, private records and transaction history stay in their original storage. See [other backup options](docs/ux-refresh.md#other-backups) for 1Sat JSON, master backups and USB keys.

Keep recovery words and private keys out of screenshots, messages and issue reports. After setup, review **Settings → Back up this wallet** for key exports and transaction history storage.

## Build with Yours

Yours is an open-source, non-custodial wallet built on BRC-100. Apps can request permission to connect, sign messages and send payments. Users can publish a BAP identity and sync transaction history across devices through a remote storage provider.

[Provider API](docs/provider-api.md) · [Run a storage provider](docs/remote-storage-provider.md) · [Test the extension](docs/ux-refresh.md#verification) · [Verify a release](docs/releasing.md)

[Contributing](CONTRIBUTING.md) · [Working with coding agents](docs/contributing-with-agents.md) · [Upstream issues](https://github.com/yours-org/yours-wallet/issues) · [@yoursxbt](https://x.com/yoursxbt) · [Discord](https://discord.gg/qHs6hTkmsf) · [MIT license](LICENSE.md)
