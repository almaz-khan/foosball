<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';

	/** A link to hand to someone: shown in full, with Copy (and Share where the device has it). */
	let { url, note }: { url: string; note?: string } = $props();

	let copied = $state(false);
	let canShare = $state(false);

	$effect(() => {
		canShare = typeof navigator !== 'undefined' && 'share' in navigator;
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// No clipboard access: the field is selectable by hand.
		}
	}

	async function share() {
		try {
			await navigator.share({ url });
		} catch {
			// Cancelled.
		}
	}
</script>

<div class="grid gap-2.5">
	<Input class="font-mono text-sm" readonly value={url} aria-label="Link" onfocus={(e) => e.currentTarget.select()} />
	<div class="flex gap-2">
		<Button onclick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
		{#if canShare}<Button variant="secondary" onclick={share}>Share…</Button>{/if}
	</div>
	{#if note}<p class="m-0 text-sm text-muted-foreground">{note}</p>{/if}
</div>
