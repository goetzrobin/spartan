/**
 * The story format. Each `*.stories.ts` file in `apps/ui-stories/stories` has one
 * `export default defineStories({...})` and one `export const Name: Story<T> = {...}` per story.
 * `tools/verify/story-to-test-pages.mjs` reads these files (it never runs them) and writes one
 * test page per story into the docs app. The lint rule `@nx/workspace-story-format` enforces the
 * exact shape the tool reads.
 */
import type {
	Component,
	EnvironmentProviders,
	EventEmitter,
	InputSignal,
	InputSignalWithTransform,
	ModelSignal,
	OutputEmitterRef,
	Provider,
	Type,
} from '@angular/core';

/* eslint-disable @typescript-eslint/no-explicit-any -- the input transforms below must match any input type */
type ModelArgs<T> = { [K in keyof T]: T[K] extends ModelSignal<infer V> ? V : T[K] } & {
	[K in keyof T as T[K] extends ModelSignal<any> ? `${K & string}Change` : never]: T[K] extends ModelSignal<infer V>
		? (value: V) => void
		: never;
};
type EventArgs<T> = { [K in keyof T]: T[K] extends EventEmitter<infer V> ? (value: V) => void : T[K] };
type OutputArgs<T> = { [K in keyof T]: T[K] extends OutputEmitterRef<infer V> ? (value: V) => void : T[K] };
type InputArgs<T> = {
	[K in keyof T]: T[K] extends InputSignal<infer V>
		? V
		: T[K] extends InputSignalWithTransform<any, infer W>
			? W
			: T[K];
};
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * The args of a story for `T`: a component's inputs as plain values and its outputs as handlers,
 * or `T` itself when it is a plain object type.
 */
export type StoryArgs<T> = InputArgs<OutputArgs<EventArgs<ModelArgs<T>>>>;

/** What a test page imports: components, directives, pipes and arrays of them. */
export type StoryImports = NonNullable<Component['imports']>;

/** What `render` returns. The test page binds `props` as its fields and uses `template` as its template. */
export interface StoryRenderResult {
	props?: Record<string, unknown>;
	template: string;
}

export type StoryRender<T> = (args: StoryArgs<T>) => StoryRenderResult;

interface StoryParts<T> {
	/** Values for the args. A test can override each one from the page URL. */
	args?: Partial<StoryArgs<T>>;
	/** Added to the test page component's `imports`. */
	imports?: StoryImports;
	/** Added to the test page component's `providers`. */
	providers?: Provider[];
	/** Added to the test page route's `providers`, for providers a component cannot take. */
	routeProviders?: (Provider | EnvironmentProviders)[];
	render?: StoryRender<T>;
}

/** The default export of a story file. Its parts apply to every story in the file. */
export interface StoryMeta<T> extends StoryParts<T> {
	/** The test pages live under `/test/<id>`, where `<id>` is the title in kebab case. */
	title: string;
	/** The component the stories show. */
	component?: Type<unknown>;
}

/**
 * What a person looking at the test page in the test explorer (`/test`) should do, and what should
 * happen. Both are string literals; the generator copies them into the explorer's manifest.
 */
export interface StoryNotes {
	try: string;
	expect: string;
}

/** One story. Its id, and so its test page route, is the export name in kebab case. */
export type Story<T = Record<string, unknown>> = StoryParts<T> & {
	/** Shown in the test explorer. It does not change the test page. */
	notes?: StoryNotes;
};

export function defineStories<T = Record<string, unknown>>(meta: StoryMeta<T>): StoryMeta<T> {
	return meta;
}

export interface ArgsToTemplateOptions<K> {
	include?: K[];
	exclude?: K[];
}

/**
 * Binds every arg that has a value: `[name]="name"` for values, `(name)="name($event)"` for
 * functions. The test page generator expands it the same way when it writes the template.
 */
export function argsToTemplate<A extends object>(args: A, options: ArgsToTemplateOptions<keyof A> = {}): string {
	return (Object.keys(args) as (keyof A & string)[])
		.filter((key) => args[key] !== undefined)
		.filter((key) => !options.include || options.include.includes(key))
		.filter((key) => !options.exclude || !options.exclude.includes(key))
		.map((key) => (typeof args[key] === 'function' ? `(${key})="${key}($event)"` : `[${key}]="${key}"`))
		.join(' ');
}
