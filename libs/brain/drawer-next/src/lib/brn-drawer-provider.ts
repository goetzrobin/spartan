import { Directive, InjectionToken, type Signal, computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnDrawerNestedReport } from './model/brn-drawer-nesting';
import { BRN_DRAWER_NO_VISUAL, type BrnDrawerVisual, brnDrawerCombinedVisual } from './model/brn-drawer-provider';
import {
	type BrnDrawerRegistryEvent,
	type BrnDrawerRegistryState,
	brnDrawerRegistryActive,
	brnDrawerRegistryReport,
	brnInitialDrawerRegistry,
	nextBrnDrawerRegistry,
} from './model/brn-drawer-registry';

export interface BrnDrawerVisualSource {
	readonly visual: Signal<BrnDrawerVisual>;
}

export interface BrnDrawerProviderRef {
	readonly active: Signal<boolean>;
	readonly visual: Signal<BrnDrawerVisual>;
	attachDrawer(drawer: BrnDrawerVisualSource): BrnDrawerNestedReport;
}

export const BRN_DRAWER_PROVIDER = new InjectionToken<BrnDrawerProviderRef>('BrnDrawerProvider');

@Directive({
	selector: '[brnDrawerProvider],brn-drawer-provider',
	exportAs: 'brnDrawerProvider',
	providers: [{ provide: BRN_DRAWER_PROVIDER, useExisting: BrnDrawerProvider }],
})
export class BrnDrawerProvider implements BrnDrawerProviderRef {
	private readonly _open = brnProgram<
		BrnDrawerRegistryState<BrnDrawerVisualSource>,
		BrnDrawerRegistryEvent<BrnDrawerVisualSource>,
		never,
		null
	>({
		initial: brnInitialDrawerRegistry(),
		update: (state, event) => ({ ...nextBrnDrawerRegistry(state, event), result: null }),
		run: () => undefined,
	});

	public readonly active = computed(() => brnDrawerRegistryActive(this._open.state()));
	public readonly visual = computed(() =>
		brnDrawerCombinedVisual(this._open.state().open.map((drawer) => drawer.visual())),
	);

	attachDrawer(drawer: BrnDrawerVisualSource): BrnDrawerNestedReport {
		return brnDrawerRegistryReport(drawer, (event) => this._open.send(event));
	}
}

@Directive({
	selector: '[brnDrawerIndent]',
	exportAs: 'brnDrawerIndent',
	host: {
		'[attr.data-active]': '_active() ? "" : null',
		'[attr.data-inactive]': '_active() ? null : ""',
		'[style.--drawer-swipe-progress]': '_visual().swipeProgress',
		'[style.--drawer-height.px]': '_visual().frontmostHeight > 0 ? _visual().frontmostHeight : null',
	},
})
export class BrnDrawerIndent {
	private readonly _provider = inject(BRN_DRAWER_PROVIDER, { optional: true });
	protected readonly _active = computed(() => this._provider?.active() ?? false);
	protected readonly _visual = computed(() => this._provider?.visual() ?? BRN_DRAWER_NO_VISUAL);
}

@Directive({
	selector: '[brnDrawerIndentBackground]',
	exportAs: 'brnDrawerIndentBackground',
	host: {
		'[attr.data-active]': '_active() ? "" : null',
		'[attr.data-inactive]': '_active() ? null : ""',
	},
})
export class BrnDrawerIndentBackground {
	private readonly _provider = inject(BRN_DRAWER_PROVIDER, { optional: true });
	protected readonly _active = computed(() => this._provider?.active() ?? false);
}
