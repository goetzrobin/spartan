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
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { type BrnCheckboxIndicatorListener, injectBrnCheckbox } from './brn-checkbox-token';
import {
	BRN_INITIAL_CHECKBOX_INDICATOR_STATE,
	type BrnCheckboxIndicatorCommand,
	type BrnCheckboxIndicatorEvent,
	type BrnCheckboxIndicatorState,
} from './model/brn-checkbox-indicator-model';
import { nextBrnCheckboxIndicatorState } from './model/brn-checkbox-indicator-steps';

type BrnCheckboxIndicatorTimeCommand =
	| { readonly type: 'after-frame'; readonly token: number }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: number };

export interface BrnCheckboxIndicatorSlot {
	readonly template: TemplateRef<unknown>;
	readonly container: ViewContainerRef;
}

export interface BrnCheckboxIndicatorProgram {
	readonly state: Signal<BrnCheckboxIndicatorState>;
	send(event: BrnCheckboxIndicatorEvent): void;
}

function elementOf(container: ViewContainerRef): HTMLElement | null {
	const view = container.get(0) as EmbeddedViewRef<unknown> | null;
	const nodes: readonly unknown[] = view?.rootNodes ?? [];
	return nodes.find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
}

export function brnCheckboxIndicatorProgram(
	part: string,
	slot: BrnCheckboxIndicatorSlot | null,
	host: HTMLElement | null,
): BrnCheckboxIndicatorProgram {
	const checkbox = injectBrnCheckbox(part);
	const destroyRef = inject(DestroyRef);
	const injector = inject(Injector);
	const changes = inject(ChangeDetectorRef);
	const zone = inject(NgZone);
	const element = (): HTMLElement | null => (slot === null ? host : elementOf(slot.container));
	const time = new BrnTimeExecutor<BrnCheckboxIndicatorTimeCommand>({
		destroyRef,
		zone,
		finished: (ended: BrnTimeEnded<BrnCheckboxIndicatorTimeCommand>) => {
			program.send({
				type: ended.command === 'after-frame' ? 'frame-passed' : 'animations-finished',
				change: ended.token,
			});
			changes.markForCheck();
		},
	});
	const run = (command: BrnCheckboxIndicatorCommand): void => {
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
	const program = brnProgram<BrnCheckboxIndicatorState, BrnCheckboxIndicatorEvent, BrnCheckboxIndicatorCommand, null>({
		initial: BRN_INITIAL_CHECKBOX_INDICATOR_STATE,
		update: (state, event) => ({ ...nextBrnCheckboxIndicatorState(state, event), result: null }),
		run,
	});
	const owner = inject(BrnCheckboxProgram);
	const listener: BrnCheckboxIndicatorListener = {
		displayChanged: () => {
			program.send({ type: 'display-changed', shown: untracked(() => checkbox.shown()) });
			changes.markForCheck();
		},
	};
	owner.send({ type: 'indicator-added', indicator: listener });
	destroyRef.onDestroy(() => {
		owner.send({ type: 'indicator-removed', indicator: listener });
		program.send({ type: 'destroyed' });
	});
	return {
		state: program.state,
		send: (event) => {
			program.send(event);
		},
	};
}
