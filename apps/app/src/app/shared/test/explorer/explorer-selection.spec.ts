import type { ExplorerComponent, ExplorerManifest } from './explorer-manifest';
import {
	explorerPreviewSrc,
	explorerSelection,
	explorerTextMatches,
	filterExplorerComponents,
	formatExplorerArgs,
} from './explorer-selection';

function component(id: string, title: string, stories: string[], group: 'next' | 'other' = 'next'): ExplorerComponent {
	return {
		id,
		title,
		source: `apps/ui-stories/stories/${id}.stories.ts`,
		group,
		docs: null,
		parity: null,
		stories: stories.map((story) => ({
			id: story,
			name: story,
			route: `/test/${id}/${story}`,
			description: null,
			notes: null,
			args: [{ key: 'side', value: "'top'" }],
		})),
	};
}

const MANIFEST: ExplorerManifest = {
	components: [
		component('popover-next', 'Popover Next', ['default', 'escape-with-tooltip']),
		component('tooltip', 'Tooltip', ['default'], 'other'),
	],
};

describe('explorerSelection', () => {
	it('reads home, a story with the args it takes, and a path that names no page', () => {
		expect(explorerSelection(MANIFEST, null, null)).toEqual({ kind: 'home' });
		expect(explorerSelection(MANIFEST, 'popover-next/nope', null)).toEqual({
			kind: 'missing',
			path: 'popover-next/nope',
		});

		const selection = explorerSelection(MANIFEST, 'popover-next/default', 'side:left;other:1');
		expect(selection.kind === 'story' && selection.args).toEqual({ side: 'left' });
		expect(explorerPreviewSrc(selection)).toBe('/test/popover-next/default?explorer=1&args=side%3Aleft');
		expect(explorerPreviewSrc({ kind: 'home' })).toBeNull();
	});

	it('formats args back, or null when there are none', () => {
		expect(formatExplorerArgs({ side: 'left', align: 'end' })).toBe('side:left;align:end');
		expect(formatExplorerArgs({})).toBeNull();
	});
});

describe('filtering', () => {
	it('matches every word in any order, ignoring case', () => {
		expect(explorerTextMatches('hover-card-next/sides Hover Card Next Sides', 'hover card sides')).toBe(true);
		expect(explorerTextMatches('hover-card-next/sides', 'SIDES hover')).toBe(true);
		expect(explorerTextMatches('hover-card-next/sides', 'hover tooltip')).toBe(false);
	});

	it('keeps whole components that match, and only the matching stories of the others', () => {
		expect(filterExplorerComponents(MANIFEST.components, '  ')).toBe(MANIFEST.components);
		const result = filterExplorerComponents(MANIFEST.components, 'tooltip');
		expect(result.map((entry) => [entry.id, entry.stories.map((story) => story.id)])).toEqual([
			['popover-next', ['escape-with-tooltip']],
			['tooltip', ['default']],
		]);
		expect(filterExplorerComponents(MANIFEST.components, 'nothing here')).toEqual([]);
	});
});
