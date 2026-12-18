import {
	afterNextRender,
	ChangeDetectorRef,
	DestroyRef,
	type EmbeddedViewRef,
	inject,
	Injector,
	NgZone,
	type Signal,
	type TemplateRef,
	untracked,
	type ViewContainerRef,
} from '@angular/core';
import { brnProgram, type BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { BrnSelectItem } from './brn-select-item';
import { BrnSelectStore } from './brn-select-store';
import {
	BRN_INITIAL_SELECT_INDICATOR_STATE,
	type BrnSelectIndicatorCommand,
	type BrnSelectIndicatorEvent,
	type BrnSelectIndicatorState,
} from './model/brn-select-indicator-model';
import { brnSelectIndicatorWaitEnded, nextBrnSelectIndicatorState } from './model/brn-select-indicator-steps';
import type { BrnSelectIndicatorRef } from './model/brn-select-model';

type BrnSelectIndicatorTimeCommand =
	| { readonly type: 'after-frame'; readonly token: number }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: number };

export interface BrnSelectItemIndicatorSlot {
	readonly template: TemplateRef<unknown>;
	readonly container: ViewContainerRef;
}

export interface BrnSelectItemIndicatorProgram {
	readonly state: Signal<BrnSelectIndicatorState>;
	attached(keepMounted: boolean): void;
	keepMountedChanged(keepMounted: boolean): void;
}

function elementOf(container: ViewContainerRef): HTMLElement | null {
	const view = container.get(0) as EmbeddedViewRef<unknown> | null;
	const nodes: readonly unknown[] = view?.rootNodes ?? [];
	return nodes.find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
}

export function brnSelectItemIndicatorProgram(
	slot: BrnSelectItemIndicatorSlot | null,
	host: HTMLElement | null,
): BrnSelectItemIndicatorProgram {
	const item = inject(BrnSelectItem);
	const destroyRef = inject(DestroyRef);
	const injector = inject(Injector);
	const changes = inject(ChangeDetectorRef);
	const element = (): HTMLElement | null => (slot === null ? host : elementOf(slot.container));
	const time = new BrnTimeExecutor<BrnSelectIndicatorTimeCommand>({
		destroyRef,
		zone: inject(NgZone),
		finished: (ended: BrnTimeEnded<BrnSelectIndicatorTimeCommand>) => {
			program.send(brnSelectIndicatorWaitEnded(ended));
			changes.markForCheck();
		},
	});
	const run = (command: BrnSelectIndicatorCommand): void => {
		switch (command.type) {
			case 'mount': {
				if (slot === null) return;
				slot.container.createEmbeddedView(slot.template);
				changes.markForCheck();
				return;
			}
			case 'unmount': {
				slot?.container.clear();
				return;
			}
			case 'await-frame': {
				time.run({ type: 'after-frame', token: command.change });
				return;
			}
			case 'await-animations': {
				if (destroyRef.destroyed) return;
				afterNextRender(
					{
						mixedReadWrite: () => {
							time.run({ type: 'after-animations', element: element(), token: command.change });
						},
					},
					{ injector },
				);
				return;
			}
		}
	};
	const program = brnProgram<BrnSelectIndicatorState, BrnSelectIndicatorEvent, BrnSelectIndicatorCommand, null>({
		initial: BRN_INITIAL_SELECT_INDICATOR_STATE,
		update: (state, event) => ({ ...nextBrnSelectIndicatorState(state, event), result: null }),
		run,
	});
	const select = inject(BrnSelectStore);
	const indicator: BrnSelectIndicatorRef = {
		displayChanged: (shown) => {
			program.send({ type: 'display-changed', shown });
			changes.markForCheck();
		},
	};
	destroyRef.onDestroy(() => {
		select.send({ type: 'indicator-removed', indicator });
		program.send({ type: 'destroyed' });
	});
	return {
		state: program.state,
		attached: (keepMounted) => {
			program.send({ type: 'attached', shown: untracked(() => item.selected()), keepMounted });
			select.send({ type: 'indicator-added', key: item, indicator });
		},
		keepMountedChanged: (keepMounted) => {
			program.send({ type: 'keep-mounted-input-changed', keepMounted });
		},
	};
}
