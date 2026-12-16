<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { sideOf, type GameView } from '#lib/game-view.ts';

	let { game, playerId = null }: { game: GameView; playerId?: number | null } = $props();

	/** Seen from one player's side: won, lost or drew. */
	const result = $derived.by(() => {
		if (playerId === null) return null;
		const side = sideOf(game, playerId);
		if (!side) return null;
		return game.winner === null ? 'draw' : game.winner === side ? 'won' : 'lost';
	});
	const resultColours = {
		won: 'bg-primary/18 text-primary',
		lost: 'bg-destructive/15 text-destructive',
		draw: 'bg-muted text-foreground'
	};
</script>

<a
	class="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-1 px-4 py-3 text-foreground no-underline [grid-template-areas:'when_when_when'_'red_score_blue'] hover:bg-muted"
	href="/games/{game.id}"
>
	<span class="flex items-center gap-2 text-[13px] text-muted-foreground [grid-area:when]">
		{game.when}
		{#if result}
			<Badge class="h-auto rounded-sm px-1.5 py-0 text-[11px] font-bold tracking-wider uppercase {resultColours[result]}">{result}</Badge>
		{/if}
	</span>
	<span class="min-w-0 border-l-3 border-current pl-2 text-team-red [grid-area:red]">
		{@render names(game.red, game.winner === 'red')}
	</span>
	<span class="text-[22px] font-bold tracking-tight text-muted-foreground tabular-nums [grid-area:score]" aria-label="{game.red.score} to {game.blue.score}">
		<span class={{ 'text-foreground': game.winner === 'red' }}>{game.red.score}</span><span class="mx-1">:</span><span
			class={{ 'text-foreground': game.winner === 'blue' }}>{game.blue.score}</span
		>
	</span>
	<span class="min-w-0 border-r-3 border-current pr-2 text-right text-team-blue [grid-area:blue]">
		{@render names(game.blue, game.winner === 'blue')}
	</span>
</a>

{#snippet names(team: GameView['red'], won: boolean)}
	<span class={['grid text-[15px] text-foreground *:truncate', won && 'font-semibold']}>
		<span title="Offense">{team.offense.name}</span>
		<span title="Defense">{team.defense.name}</span>
	</span>
{/snippet}
