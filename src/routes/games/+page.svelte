<script lang="ts">
	import { page } from '$app/state';
	import GameRow from '#lib/components/GameRow.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const id = $props.id();
	const submitOnChange = (e: Event) => (e.currentTarget as HTMLInputElement | HTMLSelectElement).form?.requestSubmit();

	const filtered = $derived(data.filter.player !== null || data.filter.from !== '' || data.filter.to !== '');

	/** The same filters, another page. */
	function withCursor(cursor: string | null): string {
		const q = new URLSearchParams(page.url.searchParams.toString());
		if (cursor) q.set('cursor', cursor);
		else q.delete('cursor');
		const s = q.toString();
		return s ? `?${s}` : '?';
	}
</script>

<svelte:head><title>Games · {page.data.member?.orgName ?? 'Foosball'}</title></svelte:head>

<div class="mb-3.5 flex items-center justify-between gap-3">
	<h1 class="m-0 text-[28px] tracking-tight">Games</h1>
	{#if page.data.can.record}<Button variant="secondary" size="sm" href="/play">Record a game</Button>{/if}
</div>

<Card.Root class="mb-3.5 block p-3">
	<form
		class="m-0 grid grid-cols-[2fr_1fr_1fr_auto] items-end gap-2.5 max-[600px]:grid-cols-2"
		method="GET"
		data-sveltekit-keepfocus
	>
		<div class="grid gap-1.5 max-[600px]:col-span-full">
			<Label for="{id}-player">Player</Label>
			<NativeSelect.Root id="{id}-player" class="w-full" name="player" value={data.filter.player ?? ''} onchange={submitOnChange}>
				<NativeSelect.Option value="">Everyone</NativeSelect.Option>
				{#each data.players as p (p.id)}
					<NativeSelect.Option value={p.id}>{p.name}{p.archived ? ' (archived)' : ''}</NativeSelect.Option>
				{/each}
			</NativeSelect.Root>
		</div>
		<div class="grid gap-1.5">
			<Label for="{id}-from">From</Label>
			<Input id="{id}-from" type="date" name="from" value={data.filter.from} onchange={submitOnChange} />
		</div>
		<div class="grid gap-1.5">
			<Label for="{id}-to">To</Label>
			<Input id="{id}-to" type="date" name="to" value={data.filter.to} onchange={submitOnChange} />
		</div>
		<noscript><Button type="submit" variant="secondary">Filter</Button></noscript>
		{#if filtered}<a class="pb-2.5 text-sm text-primary" href="/games">Clear</a>{/if}
	</form>
</Card.Root>

{#if data.games.length === 0}
	<Card.Root class="block px-4 py-6 text-center text-muted-foreground">
		{#if filtered}No games match these filters.{:else}No games yet.{#if page.data.can.record}{' '}<a href="/play">Record the first one.</a>{/if}{/if}
	</Card.Root>
{:else}
	<Card.Root class="block py-0">
		<!-- .list: the end-to-end tests count the games by it. -->
		<ul class="list m-0 list-none divide-y divide-border p-0">
			{#each data.games as game (game.id)}
				<li><GameRow {game} playerId={data.filter.player} /></li>
			{/each}
		</ul>
	</Card.Root>
{/if}

{#if data.next || data.paged}
	<nav class="flex justify-between px-1 py-3.5 *:font-semibold *:text-primary *:no-underline" aria-label="Pages">
		{#if data.paged}<a href={withCursor(null)}>Newest</a>{:else}<span></span>{/if}
		{#if data.next}<a href={withCursor(data.next)}>Older games</a>{/if}
	</nav>
{/if}
