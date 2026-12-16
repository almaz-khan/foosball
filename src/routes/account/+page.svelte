<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editingName = $state(false);
	const id = $props.id();

	const block = 'mb-3.5 grid gap-3 p-4.5';
	const h2 = 'm-0 text-[18px]';
</script>

<svelte:head><title>Account · Foosball</title></svelte:head>

<h1 class="m-0 mb-3.5 text-[28px] tracking-tight">Account</h1>

<Card.Root class={block}>
	<h2 class={h2}>Name</h2>
	{#if editingName}
		<form class="m-0 flex items-center gap-2" method="POST" action="?/rename" use:enhance={() => async ({ update, result }) => {
			await update({ reset: false });
			if (result.type === 'success') editingName = false;
		}}>
			<Label class="sr-only" for="{id}-name">Your name</Label>
			<Input id="{id}-name" class="min-w-0 flex-1" name="name" value={page.data.userName} maxlength={40} required autocomplete="name" />
			<Button type="submit">Save</Button>
			<Button variant="secondary" onclick={() => (editingName = false)}>Cancel</Button>
		</form>
		{#if form?.nameError}<p class="m-0 text-sm text-destructive" role="alert">{form.nameError}</p>{/if}
	{:else}
		<div class="flex items-center gap-2">
			<span class="min-w-0 flex-1 text-[17px] font-medium">{page.data.userName}</span>
			<Button variant="secondary" onclick={() => (editingName = true)}>Change</Button>
		</div>
	{/if}
</Card.Root>

<Card.Root class={block}>
	<h2 class={h2}>Passkeys</h2>
	<p class="m-0 text-sm text-muted-foreground">
		You sign in at <a href={data.hubUrl}>{data.hubHost}</a>, the sign-in shared by all of almaz.dev’s apps. Add or
		remove your passkeys there.
	</p>
</Card.Root>

{#if data.orgs.length > 0}
	<Card.Root class={block}>
		<h2 class={h2}>Orgs</h2>
		<ul class="rows m-0 list-none divide-y divide-border p-0">
			{#each data.orgs as o (o.slug)}
				<li class="flex items-center gap-3 py-2.5">
					<div class="grid min-w-0 flex-1">
						<strong>{o.name}{#if o.role === 'admin'}<Badge variant="muted" class="ml-2">admin</Badge>{/if}</strong>
						<small class="text-muted-foreground">{o.playerName ? `You play as ${o.playerName}` : 'You watch: not linked to a player'}</small>
					</div>
					{#if o.current}
						<span class="text-sm text-muted-foreground">Current</span>
					{:else}
						<form class="m-0" method="POST" action="?/switchOrg">
							<input type="hidden" name="org" value={o.slug} />
							<Button type="submit" variant="secondary">Open</Button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	</Card.Root>
{/if}
