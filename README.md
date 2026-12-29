<div align="center">

<img src="public/brand/icon-192.png" width="72" height="72" alt="">

# Yours Wallet

**Browse your collectibles like a box of cards. Send and receive BSV from the same Chrome wallet.**

**[Watch a pack open in five seconds →](docs/ux-refresh.md#open-your-first-pack)**

[Try the demo in Chrome](#try-the-demo-in-chrome) · [Connect an app](docs/provider-api.md) · [Explore the code](#build-with-yours)

</div>

A friend asks, **“Can you show me that card with the pink sunset and the sunglasses?”**

You remember the artwork, but which set was it in?

In Yours, each account is a **deck**. The Flexfolio demo deck holds **127 collectibles across nine sets**. Open it and you’ll spot _Vapor Pepe_ right on top. Flip the card to see the set name, _Counterfeit Rares_.

<table>
<tr>
<th width="33%">Open deck</th>
<th width="33%">Pick a card</th>
<th width="33%">Flip it over</th>
</tr>
<tr>
<td align="center"><a href="docs/images/flexfolio.png"><img src="docs/images/flexfolio.png" width="248" alt="The open Flexfolio deck box in Demo, with 127 collectibles across nine sets and a View cards button."></a></td>
<td align="center"><a href="docs/images/vapor-pepe.png"><img src="docs/images/vapor-pepe.png" width="248" alt="Vapor Pepe wearing sunglasses against a pink sunset, shown as card 1 of 127."></a></td>
<td align="center"><a href="docs/images/counterfeit-rares.png"><img src="docs/images/counterfeit-rares.png" width="248" alt="The reverse of Vapor Pepe shows the Counterfeit Rares set name."></a></td>
</tr>
</table>

## Inside your wallet

**Which account holds that card?** After unlocking, open the tab with your account name. You can preview the last artwork loaded for each deck without switching accounts. Choose **Switch** when you’re ready to use one.

- **Collection** opens as an album. Search by name, set or outpoint, group favorites into folders, or select several collectibles to transfer together.
- **Cash** brings BSV, BSV-21 tokens and MNEE together. Send a payment or check your BSV and MNEE history. Use **Receive** to show your address and QR code.
- **Catalog** shows public 1Sat Ordinals listings and completed sales on Mainnet. Browsing is read-only. You can [cancel an existing listing](docs/ordlock-listing-disable.md) from Collection.
- **Apps** lets you review connected sites, revoke permissions and open tools such as the transaction decoder.

Keep the wallet beside a site with **Wallet view → Open in side panel**, or use the toolbar popup for a quick payment.

## Try the demo in Chrome

For the version shown here, build [`ux-refresh`](https://github.com/vincemedia/yours-wallet-browser-extension/tree/ux-refresh) from this fork. The [Chrome Web Store listing](https://chromewebstore.google.com/detail/yours-wallet/mlbnicldlpdimbjdcncnklfempedeipj) is for the [upstream Yours Wallet](https://github.com/yours-org/yours-wallet).

Use [Node.js 24.22.1](.nvmrc) and [Bun 1.2.10](.bun-version) for this build.

```sh
git clone --branch ux-refresh --single-branch https://github.com/vincemedia/yours-wallet-browser-extension.git
cd yours-wallet-browser-extension
bun install --frozen-lockfile
bun run build
bun run verify:build
```

1. In a separate Chrome profile, open `chrome://extensions` and enable **Developer mode**. Running two copies of Yours in one profile can cause duplicate prompts.
2. Choose **Load unpacked** and select the generated `build/` folder.
3. Open Yours. A fresh install starts in **Demo**. Choose **Flexfolio**, tap the deck box and select **View cards**. Tap the card to flip it.

Demo uses sample data. You can [open a pack](docs/ux-refresh.md#open-your-first-pack) or try a trade without creating a wallet or moving funds. Leaving Demo clears the session.

**Ready for your own deck?** Choose **Set up wallet** to create or restore an account. Mainnet is the default. Choose Testnet for testing. Review **Settings → Wallet Backup** for key exports, a master backup and transaction history storage.

## Build with Yours

Yours is an open-source, non-custodial wallet built on BRC-100. Apps can request permission to connect, sign messages and send payments. Users can publish a BAP identity and sync transaction history across devices through a remote storage provider.

[Provider API](docs/provider-api.md) · [Run a storage provider](docs/remote-storage-provider.md) · [Test the extension](docs/ux-refresh.md#verification) · [Verify a release](docs/releasing.md)

[Contributing](CONTRIBUTING.md) · [Working with coding agents](docs/contributing-with-agents.md) · [Upstream issues](https://github.com/yours-org/yours-wallet/issues) · [@yoursxbt](https://x.com/yoursxbt) · [Discord](https://discord.gg/qHs6hTkmsf) · [MIT license](LICENSE.md)
