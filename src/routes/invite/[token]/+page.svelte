<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let busy = $state(false);

	const role = $derived(data.invite?.role === 'admin' ? 'an admin' : 'a member');
</script>

<svelte:head><title>Invitation · Foosball</title></svelte:head>

<Card.Root class="mx-auto mt-[8vh] block w-full max-w-[400px] px-7 pt-9 pb-7.5 text-center">
	{#if !data.invite}
		<h1 class="m-0 mb-1.5 text-[26px] font-bold tracking-tight">Invitation</h1>
		<p class="m-0 mb-5.5 text-muted-foreground">This invite was already used or has expired.</p>
		<p class="m-0 mb-4 text-sm text-muted-foreground">Ask whoever sent it for a new one.</p>
		<Button variant="secondary" class="w-full" href="/">Open Foosball</Button>
	{:else}
		<h1 class="m-0 mb-1.5 text-[26px] font-bold tracking-tight">{data.invite.orgName}</h1>
		<p class="m-0 mb-5.5 text-muted-foreground">
			You’re invited to join as {role}{#if data.invite.playerName}, playing as
				<strong>{data.invite.playerName}</strong>{/if}.
		</p>

		{#if data.alreadyMember}
			<p class="m-0 mb-4 text-sm text-muted-foreground">You’re already a member, signed in as <strong>{data.signedInAs}</strong>.</p>
			<Button class="w-full" href="/">Open {data.invite.orgName}</Button>
		{:else}
			<form class="m-0" method="POST" action="?/join" use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update();
					busy = false;
				};
			}}>
				<Button type="submit" class="w-full" disabled={busy}>Join as {data.signedInAs}</Button>
			</form>
			<p class="m-0 mb-4 text-sm text-muted-foreground mt-4 mb-0">
				Not {data.signedInAs}?
				<Button variant="link" size="inline" type="submit" form="sign-out">Sign out</Button> and open this link again.
			</p>
			<form id="sign-out" method="POST" action="/auth/logout" hidden></form>
		{/if}

		{#if form?.message}<p class="m-0 mt-4 text-sm text-destructive" role="alert">{form.message}</p>{/if}
	{/if}
</Card.Root>
