<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import {
		addPoint,
		backToSetup,
		formFields,
		isSeated,
		newPlay,
		restore,
		seat,
		SEATS,
		start,
		swapPositions,
		swapSides,
		tapSeat,
		type Play,
		type SeatName
	} from '#lib/play.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const newKey = () => crypto.randomUUID();

	// The server render shows an empty table; the browser then restores any game in progress.
	let play = $state<Play>(newPlay('pending'));
	let restored = $state(false);

	onMount(() => {
		let stored: string | null = null;
		try {
			stored = localStorage.getItem(data.storageKey);
		} catch {
			// Private mode or blocked storage: the game just won't survive a reload.
		}
		play = restore(stored) ?? newPlay(newKey());
		restored = true;
	});

	$effect(() => {
		if (!restored) return;
		const snapshot = JSON.stringify(play);
		try {
			localStorage.setItem(data.storageKey, snapshot);
		} catch {
			// As above.
		}
	});

	const names = $derived(new Map(data.players.map((p) => [p.id, p.name])));
	const nameOf = (id: number | null) => (id === null ? null : (names.get(id) ?? 'Removed player'));
	const seatedIds = $derived(new Set(SEATS.map((s) => play.seats[s]).filter((id) => id !== null)));
	// Me first, then the roster as listed.
	const pool = $derived(
		[...data.players].sort((a, b) => Number(b.id === data.me) - Number(a.id === data.me))
	);

	// ---------------------------------------------------------------- live clock

	let now = $state(Date.now());
	$effect(() => {
		if (play.phase !== 'live' || !play.startedAt) return;
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});
	const elapsed = $derived.by(() => {
		if (!play.startedAt) return null;
		const s = Math.max(0, Math.floor((now - Date.parse(play.startedAt)) / 1000));
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	});

	// Keep the phone awake next to the table while a game is on.
	$effect(() => {
		if (play.phase !== 'live' || !('wakeLock' in navigator)) return;
		let lock: WakeLockSentinel | null = null;
		let released = false;
		navigator.wakeLock
			.request('screen')
			.then((l) => {
				if (released) l.release().catch(() => {});
				else lock = l;
			})
			.catch(() => {});
		return () => {
			released = true;
			lock?.release().catch(() => {});
		};
	});

	// ---------------------------------------------------------------- guests

	let addingGuest = $state(false);
	let guestBusy = $state(false);

	// ---------------------------------------------------------------- finishing

	let confirming = $state(false);
	let discarding = $state(false);
	let saving = $state(false);
	let saveError = $state<string | null>(null);

	const leader = $derived(
		play.score.red > play.score.blue ? 'red' : play.score.blue > play.score.red ? 'blue' : null
	);
	const seatLabel = (s: SeatName) => s.split('.')[1];

	const id = $props.id();
	const teamText = { red: 'text-team-red', blue: 'text-team-blue' } as const;
	const teamBorder = { red: 'border-team-red', blue: 'border-team-blue' } as const;
	// The live board's colour, read by its parts: --team.
	const teamVar = { red: '[--team:var(--color-team-red)]', blue: '[--team:var(--color-team-blue)]' } as const;
</script>

<svelte:head><title>Play · {data.member?.orgName ?? 'Foosball'}</title></svelte:head>

{#if play.phase === 'setup'}
	<section class="grid gap-3.5">
		<div class="grid grid-cols-2 gap-2.5">
			{#each ['red', 'blue'] as const as team (team)}
				<!-- .team, .seat, .chip, .side, .score, .clock, .confirm: the end-to-end tests find the table by them. -->
				<div class={['team grid gap-2 rounded-(--card-radius) bg-[color-mix(in_srgb,currentColor_9%,var(--card))] p-3', team, teamText[team]]}>
					<div class="flex items-center justify-between">
						<h2 class="m-0 text-[13px] tracking-widest uppercase">{team}</h2>
						<Button
							variant="plain"
							size="icon-sm"
							class="text-[18px] font-normal text-current"
							title="Swap offense and defense"
							aria-label="Swap {team} offense and defense"
							onclick={() => (play = swapPositions(play, team))}>⇅</Button
						>
					</div>
					{#each SEATS.filter((s) => s.startsWith(team)) as s (s)}
						<Button
							variant="plain"
							class={[
								'seat grid h-auto min-h-[58px] items-stretch justify-normal gap-0.5 border-2 bg-card px-2.5 py-2 text-left whitespace-normal text-foreground',
								play.selected === s ? `selected ${teamBorder[team]}` : 'border-transparent',
								play.seats[s] === null && 'empty'
							]}
							aria-pressed={play.selected === s}
							onclick={() => (play = tapSeat(play, s))}
						>
							<small class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{seatLabel(s)}</small>
							<span class={play.seats[s] === null ? 'font-normal text-muted-foreground' : ''}>{nameOf(play.seats[s]) ?? (play.selected === s ? 'Choose below' : 'Empty')}</span>
						</Button>
					{/each}
				</div>
			{/each}
		</div>
		<Button
			variant="secondary"
			class="justify-self-center rounded-(--pill) px-[13px] py-[5px] text-sm font-normal text-foreground"
			onclick={() => (play = swapSides(play))}>⇄ Swap sides</Button
		>

		<h3 class="m-0 mt-1.5 text-[15px] font-semibold text-muted-foreground">{play.selected ? `Who plays ${play.selected.replace('.', ' ')}?` : 'Tap players to seat them'}</h3>
		<div class="flex flex-wrap gap-2">
			{#each pool as p (p.id)}
				<Button
					variant="plain"
					class={['chip rounded-(--pill) border-border bg-card px-[13px] py-[9px] text-[15px] font-normal text-foreground', seatedIds.has(p.id) && 'seated opacity-35']}
					onclick={() => (play = seat(play, p.id))}
				>
					{p.name}{p.id === data.me ? ' (you)' : ''}
				</Button>
			{/each}
			{#if !addingGuest}
				<Button
					variant="plain"
					class="chip rounded-(--pill) bg-muted px-[13px] py-[9px] text-[15px] text-primary"
					onclick={() => (addingGuest = true)}>+ Guest</Button
				>
			{/if}
		</div>

		{#if addingGuest}
			<Card.Root class="block p-3.5">
				<form
					class="m-0 grid grid-cols-2 gap-2.5"
					method="POST"
					action="?/addPlayer"
					use:enhance={() => {
						guestBusy = true;
						return async ({ result, update }) => {
							if (result.type === 'success' && result.data?.added) {
								const added = result.data.added as { id: number };
								await update();
								play = seat(play, added.id);
								addingGuest = false;
							} else {
								await update({ reset: false });
							}
							guestBusy = false;
						};
					}}
				>
					<div class="grid gap-1.5">
						<Label for="{id}-first">First name</Label>
						<!-- svelte-ignore a11y_autofocus -->
						<Input id="{id}-first" name="first_name" maxlength={60} required autofocus autocomplete="off" />
					</div>
					<div class="grid gap-1.5">
						<Label for="{id}-last">Last name</Label>
						<Input id="{id}-last" name="last_name" maxlength={60} autocomplete="off" />
					</div>
					<div class="col-span-full flex items-center gap-2">
						<Button type="submit" disabled={guestBusy}>Add and seat</Button>
						<Button variant="secondary" onclick={() => (addingGuest = false)}>Cancel</Button>
					</div>
					{#if form?.addError}<p class="col-span-full m-0 text-sm text-destructive" role="alert">{form.addError}</p>{/if}
				</form>
			</Card.Root>
		{/if}

		<div class="mt-1.5 grid gap-2">
			<Button size="lg" disabled={!isSeated(play)} onclick={() => (play = start(play, true))}>Start game</Button>
			<Button variant="secondary" disabled={!isSeated(play)} onclick={() => (play = start(play, false))}>Enter a final score</Button>
		</div>
	</section>
{:else}
	<section class="grid gap-3.5">
		<div class="flex items-center justify-between">
			<span class="clock text-[20px] font-bold tabular-nums" aria-label="Time played">{elapsed ?? 'Final score'}</span>
			{#if discarding}
				<span class="flex items-center gap-2">
					<Button variant="link" size="inline" class="text-destructive" onclick={() => { play = backToSetup(play); discarding = false; }}>Discard game</Button>
					<Button variant="link" size="inline" onclick={() => (discarding = false)}>Keep</Button>
				</span>
			{:else}
				<Button variant="link" size="inline" onclick={() => (discarding = true)}>Discard</Button>
			{/if}
		</div>

		<div class="grid grid-cols-2 gap-2.5">
			{#each ['red', 'blue'] as const as team (team)}
				{@const bg = leader === team
					? 'bg-[color-mix(in_srgb,var(--team)_26%,var(--card))]'
					: 'bg-[color-mix(in_srgb,var(--team)_14%,var(--card))]'}
				<div class={['side grid gap-2', team, teamVar[team], leader === team && 'leading']}>
					<Button
						variant="plain"
						class={[
							'grid h-auto min-h-[min(52vh,420px)] touch-manipulation content-center justify-items-center gap-1.5 rounded-[calc(var(--radius)*20/12)] px-2 py-4 font-normal whitespace-normal text-foreground transition-transform duration-80 ease-in-out active:scale-98',
							bg
						]}
						aria-label="Goal for {team}"
						onclick={() => (play = addPoint(play, team, 1))}
					>
						<span class="text-[13px] font-bold tracking-widest text-(--team) uppercase">{team}</span>
						<span class="score text-[clamp(72px,24vw,140px)] leading-none font-extrabold tabular-nums">{play.score[team]}</span>
						<span class="grid justify-items-center text-center text-[15px] font-medium">
							<span>{nameOf(play.seats[`${team}.offense`])}</span>
							<span>{nameOf(play.seats[`${team}.defense`])}</span>
						</span>
					</Button>
					<Button
						variant="secondary"
						class="touch-manipulation p-[11px] text-foreground disabled:opacity-40"
						aria-label="Take a goal back from {team}"
						disabled={play.score[team] === 0}
						onclick={() => (play = addPoint(play, team, -1))}>−1</Button
					>
				</div>
			{/each}
		</div>

		{#if confirming}
			<Card.Root class="confirm block p-4">
				<form
					class="m-0 grid gap-3"
					method="POST"
					action="?/save"
					use:enhance={({ formData }) => {
						for (const [k, v] of Object.entries(formFields(play))) formData.set(k, v);
						saving = true;
						saveError = null;
						return async ({ result, update }) => {
							if (result.type === 'redirect') {
								// Saved: the same four stay seated for a rematch, under a new key.
								play = { ...backToSetup(play), clientKey: newKey() };
								confirming = false;
							} else if (result.type === 'error') {
								saveError = 'Could not reach the server. Your game is kept here: try again.';
							}
							await update();
							saving = false;
						};
					}}
				>
					<p class="m-0 text-[17px]">
						Save <strong class="text-team-red">red {play.score.red}</strong> : <strong class="text-team-blue">{play.score.blue} blue</strong>{leader ? '' : ' (a draw)'}?
					</p>
					<div class="flex items-center gap-2">
						<Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save game'}</Button>
						<Button variant="secondary" onclick={() => (confirming = false)}>Keep playing</Button>
					</div>
					{#if saveError ?? form?.saveError}<p class="m-0 text-sm text-destructive" role="alert">{saveError ?? form?.saveError}</p>{/if}
				</form>
			</Card.Root>
		{:else}
			<Button size="lg" onclick={() => (confirming = true)}>Finish game</Button>
		{/if}
	</section>
{/if}
