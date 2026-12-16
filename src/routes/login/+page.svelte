<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const errors = {
		denied: 'This account doesn’t have access to Foosball. Ask whoever runs it.',
		method: 'Foosball needs a sign-in with a passkey.',
		failed: 'Signing in didn’t work. Try again.',
		expired: 'That sign-in took too long or was already used. Try again.',
		unavailable: 'The sign-in service can’t be reached right now. Try again in a minute.'
	};
</script>

<svelte:head><title>Sign in · Foosball</title></svelte:head>

<Card.Root class="mx-auto mt-[8vh] block w-full max-w-[400px] px-7 pt-9 pb-7.5 text-center">
	<h1 class="m-0 mb-1.5 text-[26px] font-bold tracking-tight">Foosball</h1>

	{#if data.error}
		<p class="m-0 mt-4 text-sm text-destructive" role="alert">{errors[data.error]}</p>
	{:else}
		<p class="m-0 mb-5.5 text-muted-foreground">You’re signed out.</p>
	{/if}
	<Button class="w-full" href={data.signInHref} data-sveltekit-reload>Sign in</Button>
	<p class="m-0 mb-4 text-sm text-muted-foreground mt-4 mb-0">Foosball signs you in with your passkey at {data.hubHost}.</p>
</Card.Root>
