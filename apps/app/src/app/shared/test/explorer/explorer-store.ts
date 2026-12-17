import { BreakpointObserver } from '@angular/cdk/layout';
import { computed, effect, inject, Injectable, InjectionToken, type Provider, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { ThemeService } from '../../theme.service';
import { loadExplorerDetails } from './explorer-details';
import {
	EXPLORER_NO_DETAILS,
	type ExplorerComponent,
	type ExplorerManifest,
	type ExplorerStory,
} from './explorer-manifest';
import {
	explorerPreviewSrc,
	explorerSelection,
	explorerStoryPath,
	filterExplorerComponents,
	formatExplorerArgs,
} from './explorer-selection';
import {
	type ExplorerEvent,
	explorerOpenChanges,
	explorerVisibleLog,
	initialExplorerState,
	nextExplorerState,
} from './explorer-state';

const EXPLORER_MANIFEST = new InjectionToken<ExplorerManifest>('ExplorerManifest');

/** Gives the test explorer the pages it lists. The generated `/test` index page provides it. */
export function provideExplorerManifest(manifest: ExplorerManifest): Provider[] {
	return [{ provide: EXPLORER_MANIFEST, useValue: manifest }, ExplorerStore];
}

/** Below this width the two side panels become sheets. */
export const EXPLORER_NARROW_QUERY = '(max-width: 1023.98px)';

/**
 * The explorer's state, in one place. The URL holds the selection (`?story=` and `?args=`), so a
 * reload or a shared link shows the same story; everything else is `ExplorerState`, changed only
 * through `dispatch`.
 */
@Injectable()
export class ExplorerStore {
	private readonly _router = inject(Router);
	private readonly _route = inject(ActivatedRoute);
	private readonly _theme = inject(ThemeService);
	private readonly _state = signal(initialExplorerState());
	private readonly _query = toSignal(this._route.queryParamMap, {
		initialValue: this._route.snapshot.queryParamMap,
	});

	public readonly manifest = inject(EXPLORER_MANIFEST);
	public readonly state = this._state.asReadonly();

	public readonly narrow = toSignal(
		inject(BreakpointObserver)
			.observe(EXPLORER_NARROW_QUERY)
			.pipe(map((result) => result.matches)),
		{ initialValue: false },
	);

	public readonly selection = computed(() =>
		explorerSelection(this.manifest, this._query().get('story'), this._query().get('args')),
	);
	public readonly component = computed(() => {
		const selection = this.selection();
		return selection.kind === 'story' ? selection.component : null;
	});
	public readonly story = computed(() => {
		const selection = this.selection();
		return selection.kind === 'story' ? selection.story : null;
	});
	public readonly previewSrc = computed(() => explorerPreviewSrc(this.selection()));

	public readonly filtered = computed(() => filterExplorerComponents(this.manifest.components, this._state().filter));
	public readonly nextComponents = computed(() => this.filtered().filter((component) => component.group === 'next'));
	public readonly upstreamComponents = computed(() =>
		this.filtered().filter((component) => component.group === 'other'),
	);
	public readonly legacyComponents = computed(() =>
		this.filtered().filter((component) => component.group === 'legacy'),
	);

	private readonly _details = resource({
		params: () => {
			const selection = this.selection();
			return selection.kind === 'story' ? explorerStoryPath(selection.component, selection.story) : undefined;
		},
		loader: ({ params }) => loadExplorerDetails(params),
	});
	/** The selected story's notes, doc comment and arg defaults, once their chunk has loaded. */
	public readonly details = computed(() => (this._details.hasValue() ? this._details.value() : EXPLORER_NO_DETAILS));

	public readonly log = computed(() => explorerVisibleLog(this._state()));
	public readonly changes = computed(() => explorerOpenChanges(this._state().log));

	public readonly chromeDark = this._theme.isDark;
	public readonly previewDark = computed(() => {
		const theme = this._state().previewTheme;
		return theme === 'app' ? this.chromeDark() : theme === 'dark';
	});

	/** The selected component's id. A string, so a new story or new args in the same component do not change it. */
	private readonly _componentId = computed(() => this.component()?.id ?? null);

	constructor() {
		// The selected component's stories show in the sidebar, on load and each time another component is selected.
		effect(() => {
			const id = this._componentId();
			if (id !== null) this.dispatch({ type: 'component-revealed', component: id });
		});
	}

	public dispatch(event: ExplorerEvent): void {
		this._state.update((state) => nextExplorerState(state, event));
	}

	public choose(component: ExplorerComponent, story: ExplorerStory): void {
		this.dispatch({ type: 'story-chosen' });
		void this._router.navigate([], {
			relativeTo: this._route,
			queryParams: { story: explorerStoryPath(component, story), args: null },
		});
	}

	public home(): void {
		this.dispatch({ type: 'story-chosen' });
		void this._router.navigate([], { relativeTo: this._route, queryParams: { story: null, args: null } });
	}

	/** Sets one arg of the selected story in the URL, or removes it with `null`. */
	public setArg(key: string, value: string | null): void {
		const selection = this.selection();
		if (selection.kind !== 'story') return;
		const args = { ...selection.args };
		if (value === null) delete args[key];
		else args[key] = value;
		void this._router.navigate([], {
			relativeTo: this._route,
			queryParams: { args: formatExplorerArgs(args) },
			queryParamsHandling: 'merge',
		});
	}

	public setDarkMode(dark: boolean): void {
		this._theme.setDarkMode(dark ? 'dark' : 'light');
	}
}
