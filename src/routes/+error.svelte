<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';

	const title = $derived(
		page.status === 404 ? 'Not found' : page.status === 403 ? 'Not allowed' : 'Something went wrong'
	);
</script>

<svelte:head><title>{title} · Foosball</title></svelte:head>

<Card.Root class="mx-auto mt-[8vh] block w-full max-w-[400px] px-7 pt-9 pb-7.5 text-center">
	<h1 class="m-0 mb-1.5 text-[26px] font-bold tracking-tight">{title}</h1>
	<p class="m-0 mb-5.5 text-muted-foreground">{page.error?.message ?? 'Try again in a moment.'}</p>
	<Button variant="secondary" class="w-full" href="/">Back to the dashboard</Button>
</Card.Root>
