# Use np-code on your iPhone

np-code opens in Safari on your iPhone and controls the agents on your Mac. Add it to your Home Screen to open it like an app. You don't need the App Store or an Apple developer account.

## Before you start

- Keep your Mac awake with np-code running. You can close the window, but quitting np-code disconnects your phone.
- For the first setup, connect the iPhone and the Mac to the same Wi-Fi. To connect from anywhere, [set up Tailscale](#use-it-away-from-home) first.

## Connect your iPhone

1. On the Mac, open **Settings → Sharing & access**, turn on **Network access**, and choose **Restart and enable**. If macOS asks whether np-code can accept incoming connections, allow it.
2. In the same page, under **Authorized clients**, choose **Create link**, then confirm with **Create link**. A QR code appears.
3. Keep **Local network** selected if you see a choice of addresses.
4. Scan the QR code with the iPhone Camera and open it in Safari.

Each link works once and expires after 5 minutes. If it fails, create a new one. Treat a link like a password.

Over Wi-Fi alone the connection isn't encrypted, so use it only on networks you trust.

## Add it to your Home Screen

1. With np-code open in Safari, tap **Share**. If you don't see it, tap **•••** first.
2. Tap **Add to Home Screen**. If it isn't listed, tap **View More**.
3. Leave **Open as Web App** on if iOS shows it, then tap **Add**.
4. Open np-code from the new icon.

If the icon asks you to pair, create another link on the Mac and choose **Copy code only**. Enter that code under **Pairing token** on the iPhone. If both devices use the same Apple Account with Handoff on, you can copy on the Mac and paste on the iPhone.

A phone paired this way stays signed in for 30 days. After that, pair it again with a new link or code.

## Use it away from home

1. Install [Tailscale](https://tailscale.com/download) on the Mac and the iPhone, and sign in to the same account on both.
2. Follow [Connect your iPhone](#connect-your-iphone), but select **Tailscale IP** instead of **Local network**.
3. [Add that page to your Home Screen](#add-it-to-your-home-screen). The same icon works at home and away while Tailscale is on.

Tailscale encrypts the connection between your devices. If you set up **Tailscale HTTPS** on the Mac, you can select it instead.

## What works differently

- np-code can't use the microphone over the **Local network** or **Tailscale IP** address. Use the dictation button on the iPhone keyboard instead.
- Safari doesn't send np-code notifications.
- A native iPhone app isn't distributed for np-code. You can [build it from the source code](../../apps/mobile/README.md) with Xcode.

## If it doesn't connect

- Check that the Mac is awake, np-code is running, and **Network access** is still on.
- On Wi-Fi, check that both devices are on the same network. Guest and public networks often block devices from reaching each other.
- If an icon that used to work stops loading, your Mac's address may have changed. Create a new link, delete the old icon, and add it again. A Tailscale address doesn't change when you switch networks.
- To remove a phone, open **Settings → Sharing & access** on the Mac and revoke it under **Authorized clients**.
