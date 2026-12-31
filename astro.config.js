import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import siteSidebar from "./src/sidebars/siteSidebar";
import starlightLinksValidator from "starlight-links-validator";

const googleAnalyticsId = 'G-63RJYNDBL1';

// https://astro.build/config
export default defineConfig({
	site: "https://docs.dusk.network",
	compressHTML: true,
	redirects: {
		'/itn/fast-sync': '/nocturne/fast-sync',
		'/itn/node-running-guide': '/nocturne/node-running-guide',
		'/itn/testnet-faucet': '/developer/faucet',
		'/nocturne/testnet-faucet': '/developer/faucet',
		'/operator/guides/nocturne-faucet': '/developer/faucet',
		'/itn/upgrade-node': '/nocturne/upgrade-node',
        '/operator/guides/archive-node': '/operator/archive-node',
        '/operator/guides/provisioner-node': '/operator/provisioner',
		'/learn/guides/dusk-mainnet-onramp': '/learn/guides/legacy',
		'/learn/guides/bep2-migration': '/learn/guides/legacy',
		'/learn/guides/erc20-staking': '/learn/guides/legacy',
		'/learn/deep-dive/assets-and-regulations/mica': '/learn/deep-dive/assets-and-regulations',
		'/learn/deep-dive/assets-and-regulations/lifecycle': '/learn/deep-dive/assets-and-regulations',
		'/learn/deep-dive/assets-and-regulations/dematerialization': '/learn/deep-dive/assets-and-regulations',
		'/learn/deep-dive/economic-protocol': '/learn/tokenomics',
		'/learn/wallet-terminology': '/learn/glossary',
		'/learn/verify-team-account': '/learn/stay-safe/',
		'/developer/integrations/hashing-algorithms': '/developer/integrations/reference',
		'/developer/integrations/addresses': '/developer/integrations/reference',
		'/developer/smart-contract/hyperstaking_tech': '/learn/hyperstaking',
		'/learn/deep-dive/dusk-evm': '/learn/dusk-evm',
		// Cloudflare owns the production HTTP 301 for both legacy URL variants.
		// Keep this Astro redirect as a noindex/canonical static-build fallback.
		'/learn/transactions': '/learn/deep-dive/duskds-tx-models/',
		'/developer/smart-contracts-dusk-evm/deploy-on-evm': '/developer/duskevm/quickstart',
		'/developer/smart-contracts-duskds': '/developer/duskvm/overview',
		'/developer/duskds': '/developer/duskvm/overview',
		'/developer/duskds/overview': '/developer/duskvm/overview',
		'/developer/duskds/quickstart': '/developer/duskvm/quickstart',
		'/developer/duskds/reference': '/developer/duskvm/reference',
		'/learn/web-wallet': '/use/wallets#web-wallet',
		'/learn/rusk-wallet': '/use/wallets#rusk-wallet',
		'/use/dusk-wallet': '/use/wallets#dusk-wallet',
	},
	integrations: [
		starlight({
			title: "Dusk Docs",
			favicon: "/favicon.ico",
			logo: {
				light: "./src/assets/logo-light.svg",
				dark: "./src/assets/logo-dark.svg",
			},
			components: {
				SiteTitle: "./src/components/SiteTitle.astro",
			},
			social: [
				{ icon: "github", label: "GitHub", href: "https://github.com/dusk-network" },
				{ icon: "x.com", label: "X", href: "https://x.com/duskfoundation" },
				{ icon: "discord", label: "Discord", href: "https://discord.com/invite/dusk-official" },
				{
					icon: "linkedin",
					label: "LinkedIn",
					href: "https://www.linkedin.com/company/dusknetwork/",
				},
				{ icon: "telegram", label: "Telegram", href: "https://t.me/DuskNetwork" },
				{ icon: "youtube", label: "YouTube", href: "https://www.youtube.com/c/DuskNetwork" },
				{ icon: "reddit", label: "Reddit", href: "https://www.reddit.com/r/dusknetwork" },
			],
			customCss: ["./src/fonts/font-face.css", "./src/styles/custom.css"],
			pagination: true,
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 4 },
			sidebar: siteSidebar,
			plugins: [starlightLinksValidator()],
			head: [
				// Starlight already links favicon.ico from the `favicon` option above.
				{
					tag: "link",
					attrs: { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon.png" },
				},
				{
					tag: "link",
					attrs: { rel: "icon", type: "image/svg+xml", sizes: "any", href: "/favicon.svg" },
				},
				{
					tag: "link",
					attrs: { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
				},
				{
					tag: "meta",
					attrs: {
						property: "og:image",
						content: "https://dusk.network/images/social/dusk-social-preview-og.png",
					},
				},
				{
					tag: "meta",
					attrs: {
						property: "og:image:alt",
						content: "Dusk - Regulated markets, settled in seconds",
					},
				},
				{
					tag: "meta",
					attrs: {
						name: "twitter:image",
						content: "https://dusk.network/images/social/dusk-social-preview-twitter.png",
					},
				},
				{
					tag: "meta",
					attrs: {
						name: "twitter:image:alt",
						content: "Dusk - Regulated markets, settled in seconds",
					},
				},
				// Adding google analytics
				{
					tag: 'script',
					attrs: {
						async: true,
						src: `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`,
					},
				},
				{
					tag: 'script',
					content: `
					window.dataLayer = window.dataLayer || [];
					function gtag(){dataLayer.push(arguments);}
					gtag('js', new Date());

					gtag('config', '${googleAnalyticsId}');
					`,
				},
			],
		}),
	],
});
