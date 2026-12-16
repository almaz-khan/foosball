<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import CopyLink from '#lib/components/CopyLink.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let inviting = $state(false);
	let playerMode = $state('new'); // new | existing | none
	let inviteName = $state('');
	let removing = $state<number | null>(null);

	const unlinked = $derived(data.players.filter((p) => p.linkedTo === null));
	/** Choices for one member's player: anyone unlinked, plus whoever they are now. */
	const choicesFor = (playerId: number | null) => data.players.filter((p) => p.linkedTo === null || p.id === playerId);
	const submitOnChange = (e: Event) => (e.currentTarget as HTMLSelectElement).form?.requestSubmit();
	const id = $props.id();

	const block = 'mb-3.5 grid gap-3.5 p-4.5';
	const field = 'grid gap-1.5';
</script>

<svelte:head><title>Admin · {page.data.member?.orgName ?? 'Foosball'}</title></svelte:head>

<h1 class="m-0 mb-3.5 text-[28px] tracking-tight">Admin</h1>

{#if form?.message}
	<Card.Root class="mb-3.5 block px-4 py-3 text-sm text-destructive" role="alert">{form.message}</Card.Root>
{/if}

<Card.Root class={block}>
	<div class="flex items-center justify-between gap-3">
		<h2 class="m-0 text-[18px]">Invites</h2>
		{#if !inviting}
			<Button size="sm" onclick={() => (inviting = true)}>Invite someone</Button>
		{/if}
	</div>

	{#if form?.invite}
		<div class="grid gap-2.5 rounded-lg bg-primary/9 p-3.5">
			<p class="m-0"><strong>Invite for {form.invite.name}</strong>. Send them this link. It works once, until {form.invite.expires}.</p>
			<CopyLink url={form.invite.link} />
		</div>
	{/if}

	{#if inviting}
		<form class="grid gap-3.5 rounded-lg bg-muted p-3.5 text-left" method="POST" action="?/invite" use:enhance={() => async ({ update, result }) => {
			await update({ reset: false });
			if (result.type === 'success') {
				inviting = false;
				inviteName = '';
			}
		}}>
			<div class="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
				<div class={field}>
					<Label for="{id}-name">Their name</Label>
					<!-- svelte-ignore a11y_autofocus -->
					<Input id="{id}-name" class="bg-card" name="name" bind:value={inviteName} maxlength={40} required autofocus autocomplete="off" />
				</div>
				<div class={field}>
					<Label for="{id}-role">Role</Label>
					<NativeSelect.Root id="{id}-role" class="w-full [&_select]:bg-card" name="role">
						<NativeSelect.Option value="member">Member</NativeSelect.Option>
						<NativeSelect.Option value="admin">Admin: manages members and the roster</NativeSelect.Option>
					</NativeSelect.Root>
				</div>
			</div>

			<fieldset class="m-0 grid gap-2 border-0 p-0">
				<legend id="{id}-mode" class="mb-1.5 p-0 text-[13px] font-semibold text-muted-foreground">At the table they are…</legend>
				<RadioGroup.Root class="gap-2" name="player_mode" bind:value={playerMode} aria-labelledby="{id}-mode">
					{@render choice('new', 'A new player')}
					{@render choice('existing', 'A player already on the roster', unlinked.length === 0)}
					{@render choice('none', 'Nobody: they only watch')}
				</RadioGroup.Root>
			</fieldset>

			{#if playerMode === 'new'}
				<div class="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
					<div class={field}>
						<Label for="{id}-first">First name</Label>
						<Input id="{id}-first" class="bg-card" name="first_name" value={inviteName.split(' ')[0] ?? ''} maxlength={60} required />
					</div>
					<div class={field}>
						<Label for="{id}-last">Last name</Label>
						<Input id="{id}-last" class="bg-card" name="last_name" value={inviteName.split(' ').slice(1).join(' ')} maxlength={60} />
					</div>
				</div>
			{:else if playerMode === 'existing'}
				<div class={field}>
					<Label for="{id}-player">Player</Label>
					<NativeSelect.Root id="{id}-player" class="w-full [&_select]:bg-card" name="player_id" required>
						{#each unlinked as p (p.id)}<NativeSelect.Option value={p.id}>{p.name}</NativeSelect.Option>{/each}
					</NativeSelect.Root>
				</div>
			{/if}

			<p class="m-0 text-sm text-muted-foreground">The link works once, for {data.inviteHours} hours. Opening it, they sign in at the login hub and join: the hub must already let them open Foosball.</p>
			<div class="flex gap-2">
				<Button type="submit">Create invite link</Button>
				<Button variant="secondary" onclick={() => (inviting = false)}>Cancel</Button>
			</div>
		</form>
	{/if}

	{#if data.invites.length}
		<!-- .rows, .members, .who: the end-to-end tests find people's rows by them. -->
		<ul class="rows m-0 list-none divide-y divide-border p-0">
			{#each data.invites as i (i.id)}
				<li class="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3">
					<div class="who grid min-w-40 flex-1">
						<strong>{i.invitedName}{#if i.role === 'admin'}<Badge variant="muted" class="ml-2">admin</Badge>{/if}</strong>
						<small class="text-muted-foreground">{i.playerName ? `as ${i.playerName}` : 'watches only'} · until {i.expires}</small>
					</div>
					<form class="m-0" method="POST" action="?/revokeInvite" use:enhance>
						<input type="hidden" name="id" value={i.id} />
						<Button type="submit" variant="link" size="inline" class="text-destructive">Revoke</Button>
					</form>
				</li>
			{/each}
		</ul>
	{:else if !inviting && !form?.invite}
		<p class="m-0 text-sm text-muted-foreground">No pending invites.</p>
	{/if}
</Card.Root>

<Card.Root class={block}>
	<h2 class="m-0 text-[18px]">Members</h2>
	<ul class="rows members m-0 list-none divide-y divide-border p-0">
		{#each data.members as m (m.userId)}
			<li class="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3">
				<div class="who grid min-w-40 flex-1">
					<strong>{m.userName}{#if m.userId === data.me}<Badge variant="muted" class="ml-2">you</Badge>{/if}</strong>
					<small class="text-muted-foreground">{m.playerName ? `plays as ${m.playerName}` : 'watches: no player'}</small>
				</div>
				<div class="flex gap-2">
					<form class="m-0" method="POST" action="?/setRole" use:enhance={() => async ({ update }) => update({ reset: false })}>
						<input type="hidden" name="user_id" value={m.userId} />
						<div class={field}>
							<Label for="{id}-role-{m.userId}">Role</Label>
							<NativeSelect.Root id="{id}-role-{m.userId}" size="sm" name="role" value={m.role} onchange={submitOnChange}>
								<NativeSelect.Option value="member">Member</NativeSelect.Option>
								<NativeSelect.Option value="admin">Admin</NativeSelect.Option>
							</NativeSelect.Root>
						</div>
					</form>
					<form class="m-0" method="POST" action="?/linkPlayer" use:enhance={() => async ({ update }) => update({ reset: false })}>
						<input type="hidden" name="user_id" value={m.userId} />
						<div class={field}>
							<Label for="{id}-player-{m.userId}">Player</Label>
							<NativeSelect.Root id="{id}-player-{m.userId}" size="sm" name="player_id" value={m.playerId ?? ''} onchange={submitOnChange}>
								<NativeSelect.Option value="">— none (watches) —</NativeSelect.Option>
								{#each choicesFor(m.playerId) as p (p.id)}<NativeSelect.Option value={p.id}>{p.name}</NativeSelect.Option>{/each}
							</NativeSelect.Root>
						</div>
					</form>
				</div>
				<div class="flex gap-3.5 text-sm">
					{#if removing === m.userId}
						<form class="m-0" method="POST" action="?/removeMember" use:enhance={() => async ({ update }) => {
							await update();
							removing = null;
						}}>
							<input type="hidden" name="user_id" value={m.userId} />
							<Button type="submit" variant="link" size="inline" class="text-destructive">{m.userId === data.me ? 'Leave the org' : `Remove ${m.userName}`}</Button>
						</form>
						<Button variant="link" size="inline" onclick={() => (removing = null)}>Keep</Button>
					{:else}
						<Button variant="link" size="inline" class="text-destructive" onclick={() => (removing = m.userId)}>{m.userId === data.me ? 'Leave' : 'Remove'}</Button>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<p class="m-0 text-sm text-muted-foreground">
		Removing someone takes them out of this org only; their games stay. Their player stays on the roster, for the
		history.
	</p>
</Card.Root>

{#snippet choice(value: string, label: string, disabled = false)}
	<div class="flex items-center gap-2">
		<RadioGroup.Item id="{id}-mode-{value}" {value} {disabled} />
		<Label for="{id}-mode-{value}" class={['text-base font-normal', disabled ? 'text-muted-foreground' : 'text-foreground']}>{label}</Label>
	</div>
{/snippet}
