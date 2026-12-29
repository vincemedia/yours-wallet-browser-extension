# Meet Yours

[Download the launch film (MP4, 42 MB)](https://raw.githubusercontent.com/vincemedia/yours-wallet-browser-extension/ux-refresh/docs/trailer/Yours-Wallet.mp4) · [Cover](Yours-Wallet.png) · [English captions](Yours-Wallet.en.srt) · [Setup tutorial](../ux-refresh.md)

A collector wants to set aside 0.1 BSV for the next find. We follow the payment from Flexfolio to Trading, then open the receiving account to see what arrived. Both accounts run in Demo. The sample transfer moves no real funds.

## The cut

| Time | What to watch for                                                                |
| ---- | -------------------------------------------------------------------------------- |
| 0:00 | A coin and a fan of collectibles introduce the two sides of the wallet.          |
| 0:06 | Open Flexfolio, turn a page in the album and flip a card.                        |
| 0:15 | Open Cash, choose the amount and pick Trading from the list of decks.            |
| 0:27 | Add “For the next find.” The beat falls away as the payment goes out.            |
| 0:37 | The same note appears in Trading. The balance changes from 0.4218 to 0.5218 BSV. |
| 0:43 | Review connected apps and wallet backups, then see the two ways to get started.  |
| 0:55 | Return to the wallet overview and try Demo in Chrome.                            |

## Production notes

We captured the Chrome extension in fresh profiles, with sample assets in Demo and disposable Testnet accounts for setup and settings. The edit uses the actual interface, with enlarged controls and balance figures for readability. The on-screen copy carries the story with the sound off.

The animation uses the wallet’s Outfit typeface, green mark and collectible artwork. A Metal renderer positions the screens in perspective and draws the moving background. The original ambient drum and bass score follows a 160 BPM edit, with page turns, taps and a chime for delivery.

The 62.5-second MP4 contains 3,750 frames of 1080p video at 60 fps, stereo audio and optional English captions. The local editing files live in the ignored `.cache/wallet-launch/` directory on the production machine. A fresh clone includes the finished film, cover and captions.

## Verify the export

Run these checks from the repository root with FFmpeg installed.

```sh
film=docs/trailer/Yours-Wallet.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames,channels -of compact "$film"
ffmpeg -v error -xerror -i "$film" -map 0:v -map 0:a -f null -
ffmpeg -v error -i "$film" -map 0:s:0 -f srt - | diff -wB docs/trailer/Yours-Wallet.en.srt -
```
