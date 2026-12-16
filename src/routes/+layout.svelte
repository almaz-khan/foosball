<script lang="ts">
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';

	let { data, children } = $props();

	const tabs = $derived([
		{ href: '/', label: 'Dashboard' },
		{ href: '/games', label: 'Games' },
		{ href: '/players', label: 'Players' },
		...(data.can.manage ? [{ href: '/admin', label: 'Admin' }] : []),
		...(data.can.record ? [{ href: '/play', label: 'Play' }] : [])
	]);
	const current = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
</script>

<!-- Light or dark as the system is: puts .dark on <html>, which the theme's dark colours hang on. -->
<ModeWatcher />

<svelte:head>
	<title>{data.member?.orgName ?? 'Foosball'}</title>
</svelte:head>

{#if data.userName}
	<header class="sticky top-0 z-10 bg-card/85 shadow-[0_1px_0_var(--border)] backdrop-blur-[16px] backdrop-saturate-[1.8]">
		<div class="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-4 pt-3 pb-2">
			<a class="truncate text-[18px] font-bold tracking-tight text-foreground no-underline" href="/">{data.member?.orgName ?? 'Foosball'}</a>
			<div class="flex shrink-0 items-center gap-3.5 text-sm">
				<a class="text-muted-foreground no-underline hover:text-foreground" href="/account" title="Your account">
					{data.userName}{#if data.member?.role === 'admin'}<Badge variant="muted" class="ml-1.5 font-normal">admin</Badge>{/if}
				</a>
				<form class="m-0" method="POST" action="/auth/logout">
					<Button type="submit" variant="link" size="inline">Sign out</Button>
				</form>
			</div>
		</div>
		{#if data.member}
			<nav class="mx-auto flex max-w-[960px] gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] max-[420px]:gap-0" aria-label="Sections">
				{#each tabs as tab (tab.href)}
					<a
						href={tab.href}
						aria-current={current(tab.href) ? 'page' : undefined}
						class={[
							// Five tabs on a phone: tighter, so Play never scrolls out of sight.
							'rounded-(--pill) px-3 py-1.5 text-[15px] font-medium whitespace-nowrap no-underline max-[420px]:px-2 max-[420px]:text-sm',
							tab.href === '/play'
								? 'ml-auto bg-primary text-primary-foreground'
								: 'text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground'
						]}
					>
						{tab.label}
					</a>
				{/each}
			</nav>
		{/if}
	</header>
{/if}

<main class="mx-auto max-w-[960px] px-4 pt-5 pb-[calc(24px+env(safe-area-inset-bottom))]">
	{@render children()}
</main>
