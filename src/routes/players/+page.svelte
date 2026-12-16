<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let adding = $state(false);
	const id = $props.id();
</script>

<svelte:head><title>Players · {page.data.member?.orgName ?? 'Foosball'}</title></svelte:head>

<div class="mb-3.5 flex items-center justify-between gap-3">
	<h1 class="m-0 text-[28px] tracking-tight">{data.archived ? 'Archived players' : 'Players'}</h1>
	{#if page.data.can.manage && !data.archived && !adding}
		<Button variant="secondary" size="sm" onclick={() => (adding = true)}>Add player</Button>
	{/if}
</div>

{#if adding}
	<Card.Root class="mb-3.5 block p-4">
		<form class="m-0 grid grid-cols-2 gap-3" method="POST" action="?/add" use:enhance>
			<div class="grid gap-1.5">
				<Label for="{id}-first">First name</Label>
				<!-- svelte-ignore a11y_autofocus -->
				<Input id="{id}-first" name="first_name" maxlength={60} required autofocus autocomplete="off" />
			</div>
			<div class="grid gap-1.5">
				<Label for="{id}-last">Last name</Label>
				<Input id="{id}-last" name="last_name" maxlength={60} autocomplete="off" />
			</div>
			<div class="col-span-full flex gap-2">
				<Button type="submit">Add</Button>
				<Button variant="secondary" onclick={() => (adding = false)}>Cancel</Button>
			</div>
			{#if form?.message}<p class="col-span-full m-0 text-sm text-destructive" role="alert">{form.message}</p>{/if}
		</form>
	</Card.Root>
{/if}

{#if data.players.length === 0}
	<Card.Root class="block px-4 py-6 text-center text-muted-foreground">
		{data.archived ? 'Nobody is archived.' : 'No players yet.'}
	</Card.Root>
{:else}
	<Card.Root class="block py-0">
		<ul class="list m-0 list-none divide-y divide-border p-0">
			{#each data.players as p (p.id)}
				<li>
					<a class="flex items-baseline justify-between gap-3 px-4 py-3.5 text-foreground no-underline hover:bg-muted" href="/players/{p.id}">
						<span class="font-medium">{p.name}</span>
						{#if p.account}<span class="text-[13px] text-muted-foreground">{p.account}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	</Card.Root>
{/if}

<p class="mx-1 my-3.5">
	{#if data.archived}
		<a class="text-[15px] text-primary no-underline" href="/players">Back to the roster</a>
	{:else if data.archivedCount > 0}
		<a class="text-[15px] text-primary no-underline" href="/players?archived">Archived ({data.archivedCount})</a>
	{/if}
</p>
