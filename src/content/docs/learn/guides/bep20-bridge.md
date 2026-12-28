---
title: Bridge DUSK from Dusk mainnet to BSC
description: Move DUSK from Dusk mainnet to BEP20 DUSK on BNB Smart Chain with Dusk Bridge or the Web Wallet.
---

Use [Dusk Bridge](https://bridge.dusk.network/) or the [Web Wallet](https://apps.dusk.network/wallet/) to send DUSK from Dusk mainnet and receive BEP20 DUSK at a BNB Smart Chain (BSC) address.

:::note[Processing Time]
Transfers to BSC can take ~10 hours. Dusk Bridge shows the estimated time and bridge fee before you connect a wallet.
:::

## At a glance

| | |
|---|---|
| Direction | Dusk mainnet to BSC |
| Interface | [Dusk Bridge](https://bridge.dusk.network/) or the [Mainnet Web Wallet](https://apps.dusk.network/wallet/) |
| Destination asset | BEP20 DUSK |
| Typical time | ~10 hours |
| Cost | Dusk transaction fee plus a 1 DUSK bridge fee |

To move ERC20 or BEP20 DUSK to Dusk mainnet, choose the network next to **Migrate from** in Dusk Bridge, or use the [mainnet migration guide](/learn/guides/mainnet-migration/).

## Before you start

You need:

- the [Dusk Wallet](/use/wallets/#dusk-wallet) browser extension for Dusk Bridge, or access to the [Web Wallet](https://apps.dusk.network/wallet/);
- more than 1 DUSK, plus enough DUSK for the network transaction fee; and
- a BSC address that you control, beginning with `0x`.

The bridge deducts 1 DUSK from the amount sent. The minimum useful transfer is therefore `1.000000001 DUSK`, which delivers `0.000000001 DUSK` on BSC.

## Bridge your DUSK

1. Open [bridge.dusk.network](https://bridge.dusk.network/) and check that the network is **Mainnet**.
2. Check that the card shows **DUSK on Dusk** under **From** and **BEP20 DUSK on BNB Smart Chain** under **To**.
3. Select **Connect Dusk Wallet** and approve the connection.
4. Enter an amount greater than 1 DUSK. Dusk Bridge sends from your public balance, so unshield DUSK first if you need to.
5. Select **Add** and enter the BSC address where you want to receive BEP20 DUSK. If an address is already filled in, check that it's yours or select **Change**.
6. Select **Review**, check the amount and the full recipient address, then confirm in the app and in Dusk Wallet.

## Send from the Web Wallet with a memo

:::caution
The memo determines which BSC address receives the BEP20 DUSK. A missing or invalid memo cannot be processed automatically and may make the transfer unrecoverable.
:::

1. Open the [Web Wallet](https://apps.dusk.network/wallet/), unlock your wallet, and open **Send**.
2. Enter the official BSC bridge account as the recipient:

   ```text
   24jFms4JqYdWb19jFn3CUjNUQz1AeRozYnwsHuUkLbXAj2gRBq598aLAJmqmsaPcsCNJTgTaJTaUZCXpT3s9UeWBsHTmd5hQx95JymZSUsmtwoibiB8AMp4bZjAiLMjmAH3x
   ```

3. In **Memo**, enter the BSC address where you want to receive BEP20 DUSK.
4. Enter an amount greater than 1 DUSK.
5. On the review screen, compare the full bridge account and memo address with the values you intended, then send the transaction.

The Web Wallet detects the bridge account and requires an EVM-formatted memo, but you remain responsible for checking that the destination address is yours.

## Verify the bridge

First confirm that the transfer succeeded in the [Dusk mainnet explorer](https://explorer.dusk.network/). The BEP20 DUSK should then appear at the BSC address you entered. The amount received is the amount sent minus the 1 DUSK bridge fee.

Dusk Bridge shows the estimated processing time. Network or operator conditions can extend it.

## Troubleshooting

**Nothing arrived after the estimated time**

Confirm that the Dusk transaction succeeded and that its memo contains the intended BSC address. Retain the Dusk transaction hash when seeking support.

**The amount sent was 1 DUSK or less**

No BSC payout is expected because the amount does not exceed the 1 DUSK bridge fee.

**The memo is missing or incorrect**

The transfer cannot be routed automatically. Do not submit another transfer until you have checked the first transaction and its memo.

**The destination is an exchange address**

Only bridge directly to an exchange when it explicitly supports BEP20 DUSK deposits to that exact address. Otherwise, use a self-custodial BSC wallet.
