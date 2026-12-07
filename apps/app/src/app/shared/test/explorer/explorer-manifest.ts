/**
 * What `tools/verify/story-to-test-pages.mjs` writes into `src/test-pages/test-explorer-manifest.ts`:
 * every test page, grouped by component, with the notes and args its story declares.
 */
export interface ExplorerManifest {
	readonly components: readonly ExplorerComponent[];
}

export interface ExplorerComponent {
	/** The folder under `/test`, such as `popover-next`. */
	readonly id: string;
	/** The story file's title, such as `Popover Next`. */
	readonly title: string;
	/** The story file the pages are generated from. */
	readonly source: string;
	/** `next` for the overlays rebuilt on the explicit-state models, `other` for the rest. */
	readonly group: 'next' | 'other';
	/** The component's docs page in this app, when there is one. */
	readonly docs: string | null;
	/** The parity inventory (`pnpm parity <name>`) whose browser tests run against these pages. */
	readonly parity: string | null;
	readonly stories: readonly ExplorerStory[];
}

export interface ExplorerStory {
	/** The page under the component, such as `default`. */
	readonly id: string;
	/** The story's export name in words. */
	readonly name: string;
	readonly route: string;
	/** The story's doc comment. */
	readonly description: string | null;
	readonly notes: ExplorerNotes | null;
	/** Inputs the page takes from `?args=key:value;...` (see `applyTestArgs`), with the story's default as source text. */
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
