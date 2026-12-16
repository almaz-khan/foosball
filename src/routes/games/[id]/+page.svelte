<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editing = $state(false);
	let confirmDelete = $state(false);
	let busy = $state(false);

	const g = $derived(data.game);
	const seats = [
		['red', 'offense'],
		['red', 'defense'],
		['blue', 'offense'],
		['blue', 'defense']
	] as const;

	const id = $props.id();
	const teamText = { red: 'text-team-red', blue: 'text-team-blue' } as const;

	const submit = () => {
		busy = true;
		return async ({ update, result }: { update: () => Promise<void>; result: { type: string } }) => {
			await update();
			busy = false;
			if (result.type === 'success') editing = false;
		};
	};
</script>

<svelte:head><title>Game · {g.red.score}:{g.blue.score}</title></svelte:head>

<a class="mb-3 inline-block text-primary no-underline" href="/games">← Games</a>

{#if page.url.searchParams.has('saved')}
	<Card.Root class="mb-3 block px-4 py-3 font-semibold text-primary" role="status">
		Game saved. <a class="ml-2 text-inherit" href="/play">Play again</a>
	</Card.Root>
{/if}

<Card.Root class="block p-5">
	<p class="m-0 text-sm text-muted-foreground">
		{g.when}{#if g.duration}{` · ${g.duration}`}{/if}
	</p>
	<div class="mt-3.5 grid grid-cols-2 gap-3">
		{#each ['red', 'blue'] as const as team (team)}
			<!-- .team and .score: the end-to-end tests read the result by them. -->
			<div class={['team grid gap-1.5 rounded-lg bg-current/10 p-3.5', team, teamText[team], team === 'blue' && 'text-right']}>
				<span class="text-[12px] font-bold tracking-wider uppercase">{team}{g.winner === team ? ' · won' : ''}</span>
				<span class={['score text-[56px] leading-none font-extrabold tabular-nums', g.winner === team ? 'text-foreground' : 'text-muted-foreground']}>{g[team].score}</span>
				{@render player(g[team].offense, 'Offense')}
				{@render player(g[team].defense, 'Defense')}
			</div>
		{/each}
	</div>
	<p class="m-0 mt-3.5 text-sm text-muted-foreground">
		{g.recordedBy ? `Recorded by ${g.recordedBy}` : 'Recorder unknown'}{#if g.source !== 'web'}{' · source '}<code class="rounded-sm bg-muted px-1.5 py-px font-mono text-[13px]">{g.source}</code>{/if}
	</p>

	{#if data.canEdit && !editing}
		<div class="mt-4 flex flex-wrap gap-2">
			<Button variant="secondary" onclick={() => (editing = true)}>Edit</Button>
			{#if confirmDelete}
				<form class="m-0" method="POST" action="?/delete" use:enhance>
					<Button type="submit" class="bg-destructive text-destructive-foreground hover:bg-destructive/80">Delete for good</Button>
				</form>
				<Button variant="secondary" onclick={() => (confirmDelete = false)}>Keep it</Button>
			{:else}
				<Button variant="secondary" class="text-destructive" onclick={() => (confirmDelete = true)}>Delete</Button>
			{/if}
		</div>
	{/if}
	{#if form?.saved && !editing}<p class="m-0 mt-3 text-sm text-primary" role="status">Saved.</p>{/if}
</Card.Root>

{#if editing}
	<Card.Root class="mt-4 block p-5">
		<form class="m-0 grid gap-3.5 text-left" method="POST" action="?/save" use:enhance={submit}>
			<h2 class="m-0 text-[20px]">Edit game</h2>
			<div class="grid grid-cols-2 gap-3">
				{#each seats as [team, position] (`${team}_${position}`)}
					<div class="grid gap-1.5">
						<Label class="{teamText[team]} capitalize" for="{id}-{team}-{position}">{team} {position}</Label>
						<NativeSelect.Root id="{id}-{team}-{position}" class="w-full" name="{team}_{position}" value={g[team][position].id} required>
							{#each data.players as p (p.id)}
								<NativeSelect.Option value={p.id}>{p.name}{p.archived ? ' (archived)' : ''}</NativeSelect.Option>
							{/each}
						</NativeSelect.Root>
					</div>
				{/each}
				{#each ['red', 'blue'] as const as team (team)}
					<div class="grid gap-1.5">
						<Label class="{teamText[team]} capitalize" for="{id}-{team}-score">{team} score</Label>
						<Input id="{id}-{team}-score" name="{team}_score" type="number" inputmode="numeric" min="0" max="99" value={g[team].score} required />
					</div>
				{/each}
				<div class="grid gap-1.5">
					<Label class="capitalize" for="{id}-started">Started</Label>
					<Input id="{id}-started" name="started_at" type="datetime-local" value={data.times.startedAt} />
				</div>
				<div class="grid gap-1.5">
					<Label class="capitalize" for="{id}-ended">Ended</Label>
					<Input id="{id}-ended" name="ended_at" type="datetime-local" value={data.times.endedAt} />
				</div>
			</div>
			<p class="m-0 text-sm text-muted-foreground">Times are in {data.zone}.</p>
			{#if form?.message}<p class="m-0 text-sm text-destructive" role="alert">{form.message}</p>{/if}
			<div class="flex flex-wrap gap-2">
				<Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
				<Button variant="secondary" onclick={() => (editing = false)}>Cancel</Button>
			</div>
		</form>
	</Card.Root>
{/if}

{#snippet player(p: { id: number; name: string }, position: string)}
	<a class="grid font-medium text-foreground no-underline" href="/players/{p.id}">
		<small class="text-[11px] tracking-wider text-muted-foreground uppercase">{position}</small>{p.name}
	</a>
{/snippet}
