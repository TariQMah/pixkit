# PixKit React Native example

Minimal Expo app that generates a Pix (BR Code) payload with
[`generateStaticPix`](../../src/generate.ts) and renders it as a QR code.
It uses only the test key from the official Banco Central static-payload
example, so it never moves money.

## Run it

```sh
cd examples/react-native
npm install
npx expo start
```

Then open the app in [Expo Go](https://expo.dev/go):

- On Android, scan the QR code shown in the terminal with Expo Go.
- On iOS, scan it with the Camera app and tap the Expo Go link.

If the dependency versions drift from your Expo SDK, align them with:

```sh
npx expo install
```

## What it shows

- An amount field (defaults to `10.00` BRL). Changing it regenerates the
  payload with `generateStaticPix`.
- The QR code for the payload, rendered with `react-native-qrcode-svg`.
- The Copia e Cola string (the payload itself) with a copy button.

The payload is built from a test-only Pix key, so the QR code is only a
demo. See the [main README](../../README.md) for the library, the CLI and
the key types PixKit supports.
