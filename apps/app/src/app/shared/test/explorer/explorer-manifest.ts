/**
 * What `tools/verify/story-to-test-pages.mjs` writes into `src/test-pages/test-explorer-manifest.ts`:
 * every test page, grouped by component, with only what the story list needs. The notes, doc
 * comments and arg defaults are in `ExplorerDetails`, loaded on demand.
 */
export interface ExplorerManifest {
	readonly components: readonly ExplorerComponent[];
}

export interface ExplorerComponent {
	/** The folder under `/test`, such as `popover-next`. */
	readonly id: string;
	/** The name the explorer lists it under: `Popover` for `popover-next`, `Popover 1.x` for `popover`. */
	readonly title: string;
	/** The story file the pages are generated from. */
	readonly source: string;
	/**
	 * `next` for the primitives rebuilt on the explicit-state models, `legacy` for the 1.x library a
	 * `next` primitive replaces, `other` for the components with no `-next` version.
	 */
	readonly group: ExplorerGroup;
	/** The component's docs page in this app, when there is one. */
	readonly docs: string | null;
	/** The parity inventory (`pnpm parity <name>`) whose browser tests run against these pages. */
	readonly parity: string | null;
	readonly stories: readonly ExplorerStory[];
}

export type ExplorerGroup = 'next' | 'other' | 'legacy';

export interface ExplorerStory {
	/** The page under the component, such as `default`. */
	readonly id: string;
	/** The story's export name in words. */
	readonly name: string;
	/** The keys the page takes from `?args=key:value;...` (see `applyTestArgs`). */
	readonly args: readonly string[];
}

/**
 * What `src/test-pages/test-explorer-details.ts` holds, loaded only once a story is chosen: the
 * details of each story that has any, by `<component>/<story>`.
 */
export type ExplorerDetails = Readonly<Record<string, ExplorerStoryDetails>>;

export interface ExplorerStoryDetails {
	/** The story's doc comment. */
	readonly description: string | null;
	readonly notes: ExplorerNotes | null;
	/** The story's default for each arg, as source text. */
	readonly args: readonly ExplorerArg[];
}

export interface ExplorerNotes {
	readonly try: string;
	readonly expect: string;
}

export interface ExplorerArg {
	readonly key: string;
	readonly value: string;
}

/** A story with no doc comment, notes or args. */
export const EXPLORER_NO_DETAILS: ExplorerStoryDetails = { description: null, notes: null, args: [] };
