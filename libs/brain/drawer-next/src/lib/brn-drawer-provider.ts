import { Directive, InjectionToken, type Signal, computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnDrawerNestingEvent,
	type BrnDrawerNestingState,
	brnInitialDrawerNestingState,
	nextBrnDrawerNestingState,
} from './model/brn-drawer-nesting';
import { BRN_DRAWER_NO_VISUAL, type BrnDrawerVisual, brnDrawerCombinedVisual } from './model/brn-drawer-provider';

export interface BrnDrawerVisualSource {
	readonly visual: Signal<BrnDrawerVisual>;
}

export type BrnDrawerOpenChange = 'opened' | 'closed';

export interface BrnDrawerProviderRef {
	readonly active: Signal<boolean>;
	readonly visual: Signal<BrnDrawerVisual>;
	drawerChanged(drawer: BrnDrawerVisualSource, change: BrnDrawerOpenChange): void;
}

export const BRN_DRAWER_PROVIDER = new InjectionToken<BrnDrawerProviderRef>('BrnDrawerProvider');

@Directive({
	selector: '[brnDrawerProvider],brn-drawer-provider',
	exportAs: 'brnDrawerProvider',
	providers: [{ provide: BRN_DRAWER_PROVIDER, useExisting: BrnDrawerProvider }],
})
export class BrnDrawerProvider implements BrnDrawerProviderRef {
	private readonly _open = brnProgram<
		BrnDrawerNestingState<BrnDrawerVisualSource>,
		BrnDrawerNestingEvent<BrnDrawerVisualSource>,
		never,
		null
	>({
		initial: brnInitialDrawerNestingState(),
		update: (state, event) => ({ ...nextBrnDrawerNestingState(state, event), result: null }),
		run: () => undefined,
	});

	public readonly active = computed(() => this._open.state().open.length > 0);
	public readonly visual = computed(() =>
		brnDrawerCombinedVisual(this._open.state().open.map((drawer) => drawer.visual())),
	);

	drawerChanged(drawer: BrnDrawerVisualSource, change: BrnDrawerOpenChange): void {
		switch (change) {
			case 'opened': {
				this._open.send({ type: 'nested-drawer-opened', child: drawer });
				return;
			}
			case 'closed': {
				this._open.send({ type: 'nested-drawer-closed', child: drawer });
				return;
			}
		}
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
