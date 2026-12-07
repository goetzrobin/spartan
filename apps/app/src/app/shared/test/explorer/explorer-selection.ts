import type { ExplorerComponent, ExplorerManifest, ExplorerStory } from './explorer-manifest';

/**
 * The query flag the explorer adds to the preview's URL. `provideExplorerReporter` reports the page's
 * popover transitions to the explorer only when it is set and the page is in a frame.
 */
export const EXPLORER_EMBED_FLAG = 'explorer';

/** The message `provideExplorerReporter` posts to the explorer for each transition. */
export const EXPLORER_TRANSITION_MESSAGE = 'spartan-test-transition';

/** What the URL selects: `?story=<component>/<story>&args=<key:value;...>`, or nothing. */
export type ExplorerSelection =
	| { readonly kind: 'home' }
	| { readonly kind: 'missing'; readonly path: string }
	| {
			readonly kind: 'story';
			readonly component: ExplorerComponent;
			readonly story: ExplorerStory;
			readonly args: Readonly<Record<string, string>>;
	  };

export function explorerSelection(
	manifest: ExplorerManifest,
	story: string | null,
	args: string | null,
): ExplorerSelection {
	if (story === null || story === '') return { kind: 'home' };
	const [componentId, storyId] = story.split('/');
	const component = manifest.components.find((candidate) => candidate.id === componentId);
	const found = component?.stories.find((candidate) => candidate.id === storyId);
	if (component === undefined || found === undefined) return { kind: 'missing', path: story };
	return { kind: 'story', component, story: found, args: parseExplorerArgs(found, args) };
}

export function explorerStoryPath(component: ExplorerComponent, story: ExplorerStory): string {
	return `${component.id}/${story.id}`;
}

/** The story's test page: `/test/<component>/<story>`. */
export function explorerStoryRoute(component: ExplorerComponent, story: ExplorerStory): string {
	return `/test/${explorerStoryPath(component, story)}`;
}

/** The args the URL sets that the story takes, in the `key:value;...` form `applyTestArgs` reads. */
export function parseExplorerArgs(story: ExplorerStory, raw: string | null): Readonly<Record<string, string>> {
	if (raw === null || raw === '') return {};
	const keys = story.args;
	const entries = raw
		.split(';')
		.map((pair) => [pair.slice(0, pair.indexOf(':')), pair.slice(pair.indexOf(':') + 1)] as const)
		.filter(([key]) => keys.includes(key));
	return Object.fromEntries(entries);
}

export function formatExplorerArgs(args: Readonly<Record<string, string>>): string | null {
	const pairs = Object.entries(args).map(([key, value]) => `${key}:${value}`);
	return pairs.length === 0 ? null : pairs.join(';');
}

/** The preview's address: the test page, flagged as embedded, with the args the URL sets. */
export function explorerPreviewSrc(selection: ExplorerSelection): string | null {
	if (selection.kind !== 'story') return null;
	const query = new URLSearchParams({ [EXPLORER_EMBED_FLAG]: '1' });
	const args = formatExplorerArgs(selection.args);
	if (args !== null) query.set('args', args);
	return `${explorerStoryRoute(selection.component, selection.story)}?${query.toString()}`;
}

/** Whether every word of `search` occurs in `text`, ignoring case, so word order does not matter. */
export function explorerTextMatches(text: string, search: string): boolean {
	const haystack = text.toLowerCase();
	return search
		.toLowerCase()
		.split(/\s+/)
		.every((word) => haystack.includes(word));
}

/** Components whose id, title or a story matches the filter, with only the matching stories. */
export function filterExplorerComponents(
	components: readonly ExplorerComponent[],
	filter: string,
): readonly ExplorerComponent[] {
	if (filter.trim() === '') return components;
	return components.flatMap((component) => {
		const own = `${component.id} ${component.title}`;
		if (explorerTextMatches(own, filter)) return [component];
		const stories = component.stories.filter((story) =>
			explorerTextMatches(`${own} ${story.id} ${story.name}`, filter),
		);
		return stories.length === 0 ? [] : [{ ...component, stories }];
	});
}
