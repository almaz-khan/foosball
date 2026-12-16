<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import GameRow from '#lib/components/GameRow.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let renaming = $state(false);
	const p = $derived(data.player);
	const id = $props.id();
</script>

<svelte:head><title>{p.name} · {page.data.member?.orgName ?? 'Foosball'}</title></svelte:head>

<a class="mb-3 inline-block text-primary no-underline" href="/players">← Players</a>

<Card.Root class="block p-5">
	<h1 class="m-0 mb-1 text-[28px] tracking-tight">{p.name}</h1>
	<p class="m-0 text-muted-foreground">
		{#if data.isMe}That’s you.{:else if data.account}Account: {data.account}{:else}No account linked.{/if}
		{#if p.archived}<Badge variant="muted" class="ml-1.5 font-normal">archived</Badge>{/if}
	</p>

	{#if page.data.can.manage}
		{#if renaming}
			<form class="m-0 mt-4 grid grid-cols-2 gap-3" method="POST" action="?/rename" use:enhance={() => async ({ update, result }) => {
				await update({ reset: false });
				if (result.type === 'success') renaming = false;
			}}>
				<div class="grid gap-1.5">
					<Label for="{id}-first">First name</Label>
					<Input id="{id}-first" name="first_name" value={p.firstName} maxlength={60} required />
				</div>
				<div class="grid gap-1.5">
					<Label for="{id}-last">Last name</Label>
					<Input id="{id}-last" name="last_name" value={p.lastName ?? ''} maxlength={60} />
				</div>
				<div class="col-span-full flex flex-wrap gap-2">
					<Button type="submit">Save</Button>
					<Button variant="secondary" onclick={() => (renaming = false)}>Cancel</Button>
				</div>
			</form>
		{:else}
			<div class="mt-4 flex flex-wrap gap-2">
				<Button variant="secondary" onclick={() => (renaming = true)}>Rename</Button>
				{#if p.archived}
					<form class="m-0" method="POST" action="?/restore" use:enhance><Button type="submit" variant="secondary">Restore</Button></form>
				{:else}
					<form class="m-0" method="POST" action="?/remove" use:enhance>
						<Button type="submit" variant="secondary" class="text-destructive" title={data.games.length ? 'Kept in the history, hidden from pickers' : 'Never played: removed for good'}>
							{data.games.length ? 'Archive' : 'Delete'}
						</Button>
					</form>
				{/if}
			</div>
		{/if}
		{#if form?.message}<p class="m-0 mt-4 text-sm text-destructive" role="alert">{form.message}</p>{/if}
	{/if}
</Card.Root>

<h2 class="mx-1 mt-6 mb-2.5 text-[20px]">Games</h2>
{#if data.games.length === 0}
	<Card.Root class="block px-4 py-6 text-center text-muted-foreground">No games yet.</Card.Root>
{:else}
	<Card.Root class="block py-0">
		<!-- .list: the end-to-end tests wait for the games by it. -->
		<ul class="list m-0 list-none divide-y divide-border p-0">
			{#each data.games as game (game.id)}
				<li><GameRow {game} playerId={p.id} /></li>
			{/each}
		</ul>
	</Card.Root>
{/if}

{#if data.next || data.paged}
	<nav class="flex justify-between px-1 py-3.5 *:font-semibold *:text-primary *:no-underline" aria-label="Pages">
		{#if data.paged}<a href="?">Newest</a>{:else}<span></span>{/if}
		{#if data.next}<a href="?cursor={encodeURIComponent(data.next)}">Older games</a>{/if}
	</nav>
{/if}
