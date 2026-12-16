<script lang="ts">
	import GameRow from '#lib/components/GameRow.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const d = $derived(data.dashboard);
	const periods = [
		{ value: 'month', label: 'This month' },
		{ value: 'year', label: 'This year' },
		{ value: 'all', label: 'All time' }
	] as const;
	const pct = (rate: number | null) => (rate === null ? '–' : `${Math.round(rate * 100)}%`);
	const diff = (n: number) => (n > 0 ? `+${n}` : String(n));
	const ranked = $derived(d ? d.standings.filter((s) => !s.provisional) : []);
	const provisional = $derived(d ? d.standings.filter((s) => s.provisional) : []);

	// The standings' cells: numbers to the right; the wide columns hide on a phone.
	const th = 'h-auto px-2 py-[9px] text-right text-[12px] font-semibold tracking-wider text-muted-foreground uppercase';
	const td = 'px-2 py-[9px] text-right';
	const wide = 'max-[600px]:hidden';
</script>

{#if !data.member || !d}
	<Card.Root class="mx-auto mt-[8vh] block w-full max-w-[400px] px-7 pt-9 pb-7.5 text-center">
		<h1 class="m-0 mb-1.5 text-[26px] font-bold tracking-tight">No org yet</h1>
		<p class="m-0 mb-5.5 text-muted-foreground">You’re signed in, but not a member of any org.</p>
		<p class="m-0 mb-4 text-sm text-muted-foreground">Ask an org’s admin to send you an invite link.</p>
	</Card.Root>
{:else}
	<div class="mb-3.5 flex items-center justify-between gap-3 max-[480px]:flex-wrap">
		<nav class="flex gap-0.5 rounded-(--pill) bg-muted p-[3px]" aria-label="Period">
			{#each periods as p (p.value)}
				<a
					class="rounded-(--pill) px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground no-underline aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-xs"
					href={p.value === 'all' ? '/' : `/?period=${p.value}`}
					aria-current={d.period === p.value ? 'page' : undefined}>{p.label}</a
				>
			{/each}
		</nav>
		{#if data.can.record}<Button size="sm" href="/play">Record a game</Button>{/if}
	</div>

	{#if !data.member.playerName}
		<Card.Root class="mb-3.5 block px-4 py-3.5 text-muted-foreground">You can follow the games. To record them, ask an admin to link you to a player.</Card.Root>
	{/if}

	{#if d.games === 0}
		<Card.Root class="mb-3.5 block px-4 py-7 text-center text-muted-foreground">
			No games {d.period === 'all' ? 'yet' : d.period === 'month' ? 'this month' : 'this year'}.
			{#if data.can.record}<a href="/play">Record one.</a>{/if}
		</Card.Root>
	{:else}
		{#if d.me}
			<Card.Root
				role="region"
				aria-label="Your record"
				class="mb-3.5 grid grid-cols-[repeat(3,auto)_1fr] items-end gap-x-6 gap-y-1 px-4.5 py-4 *:grid max-[480px]:grid-cols-3"
			>
				<div>{@render stat(String(d.me.played), 'played')}</div>
				<div>{@render stat(pct(d.me.winRate), 'won')}</div>
				<div>{@render stat(diff(d.me.goalsFor - d.me.goalsAgainst), 'goal diff')}</div>
				<div class="max-[480px]:col-span-full">
					<strong class="truncate text-[18px]">{d.me.bestPartner?.name ?? '–'}</strong>
					<span class="text-[13px] text-muted-foreground">{d.me.bestPartner ? `best partner · ${d.me.bestPartner.won}/${d.me.bestPartner.played} won` : 'best partner (3+ games together)'}</span>
				</div>
			</Card.Root>
		{/if}

		<Card.Root class="mb-5 block pt-4 pb-1.5">
			<h2 class="m-0 px-4 pb-2 text-[18px]">
				Standings <small class="ml-1.5 text-[13px] font-medium text-muted-foreground">{d.games} {d.games === 1 ? 'game' : 'games'}</small>
			</h2>
			<Table.Root class="text-[15px] tabular-nums [&_tr>*:first-child]:pl-4 [&_tr>*:last-child]:pr-4">
				<Table.Header>
					<Table.Row class="hover:bg-transparent">
						<Table.Head class="{th} w-[1%] text-left">#</Table.Head>
						<Table.Head class="{th} text-left">Player</Table.Head>
						<Table.Head class={th}>P</Table.Head>
						<Table.Head class={th}>W</Table.Head>
						<Table.Head class={th}>L</Table.Head>
						<Table.Head class={th}>Win</Table.Head>
						<Table.Head class="{th} {wide}">Goals</Table.Head>
						<Table.Head class={th}>±</Table.Head>
						<Table.Head class="{th} {wide}" title="Won as offense / defense">Off · Def</Table.Head>
						<Table.Head class="{th} {wide} text-left">Best partner</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each ranked as s, i (s.playerId)}
						{@render row(s, String(i + 1))}
					{/each}
					{#if provisional.length}
						<Table.Row class="hover:bg-transparent">
							<Table.Cell colspan={10} class="{td} pt-3.5 text-left text-[12px] tracking-wider text-muted-foreground uppercase">Fewer than 3 games</Table.Cell>
						</Table.Row>
						{#each provisional as s (s.playerId)}
							{@render row(s, '')}
						{/each}
					{/if}
				</Table.Body>
			</Table.Root>
		</Card.Root>

		<section>
			<div class="mx-1 mb-2.5 flex items-baseline justify-between">
				<h2 class="m-0 text-[18px]">Recent games</h2>
				<a class="text-[15px] text-primary no-underline" href="/games">All games</a>
			</div>
			<Card.Root class="block py-0">
				<ul class="list m-0 list-none divide-y divide-border p-0">
					{#each d.recent as game (game.id)}
						<li><GameRow {game} playerId={data.member.playerId} /></li>
					{/each}
				</ul>
			</Card.Root>
		</section>
	{/if}
{/if}

{#snippet stat(value: string, label: string)}
	<strong class="text-[24px] tracking-tight tabular-nums">{value}</strong>
	<span class="text-[13px] text-muted-foreground">{label}</span>
{/snippet}

{#snippet row(s: NonNullable<typeof d>['standings'][number], rank: string)}
	{@const mine = s.playerId === data.member?.playerId}
	<!-- .mine and .rank: the end-to-end tests find your row and the ranks by them. -->
	<Table.Row class={mine ? 'mine bg-primary/9 hover:bg-primary/9' : 'hover:bg-transparent'}>
		<Table.Cell class="rank {td} w-[1%] text-left text-muted-foreground">{rank}</Table.Cell>
		<Table.Cell class="{td} text-left"><a class="font-medium text-foreground no-underline hover:underline" href="/players/{s.playerId}">{s.name}</a></Table.Cell>
		<Table.Cell class={td}>{s.played}</Table.Cell>
		<Table.Cell class={td}>{s.won}</Table.Cell>
		<Table.Cell class={td}>{s.lost}</Table.Cell>
		<Table.Cell class="{td} font-bold">{pct(s.winRate)}</Table.Cell>
		<Table.Cell class="{td} {wide}">{s.goalsFor}:{s.goalsAgainst}</Table.Cell>
		<Table.Cell class={td}>{diff(s.goalsFor - s.goalsAgainst)}</Table.Cell>
		<Table.Cell class="{td} {wide} text-muted-foreground">{s.asOffense.won}/{s.asOffense.played} · {s.asDefense.won}/{s.asDefense.played}</Table.Cell>
		<Table.Cell class="{td} {wide} text-left">{s.bestPartner?.name ?? '–'}</Table.Cell>
	</Table.Row>
{/snippet}
