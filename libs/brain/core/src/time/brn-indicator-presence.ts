import {
	ChangeDetectorRef,
	DestroyRef,
	type EmbeddedViewRef,
	Injector,
	NgZone,
	type Signal,
	type TemplateRef,
	type ViewContainerRef,
	afterNextRender,
	inject,
} from '@angular/core';
import {
	BRN_INITIAL_INDICATOR_PRESENCE,
	type BrnIndicatorPresenceCommand,
	type BrnIndicatorPresenceEvent,
	type BrnIndicatorPresenceState,
	brnIndicatorPresenceWaitEnded,
	nextBrnIndicatorPresenceState,
} from '@spartan-ng/brain/core/pure';
import { brnProgram } from '../helpers/brn-program';
import { BrnTimeExecutor } from './brn-time-executor';

type BrnIndicatorTimeCommand =
	| { readonly type: 'after-frame'; readonly token: number }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: number };

export type BrnIndicatorSurface =
	| {
			readonly kind: 'slot';
			readonly template: TemplateRef<unknown>;
			readonly container: ViewContainerRef;
			keepMounted(): boolean;
	  }
	| { readonly kind: 'host'; readonly element: HTMLElement };

export interface BrnIndicatorPresence {
	readonly state: Signal<BrnIndicatorPresenceState>;
	attached(shown: boolean): void;
	keepMountedChanged(): void;
	displayChanged(shown: boolean): void;
	destroyed(): void;
}

function keepsMounted(surface: BrnIndicatorSurface): boolean {
	switch (surface.kind) {
		case 'host': {
			return true;
		}
		case 'slot': {
			return surface.keepMounted();
		}
	}
}

function elementOf(surface: BrnIndicatorSurface): HTMLElement | null {
	switch (surface.kind) {
		case 'host': {
			return surface.element;
		}
		case 'slot': {
			const view = surface.container.get(0) as EmbeddedViewRef<unknown> | null;
			const nodes: readonly unknown[] = view?.rootNodes ?? [];
			return nodes.find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
		}
	}
}

/**
 * Runs the indicator presence model: mounts the slot's template while the indicator is shown, and
 * unmounts it once its exit animations end. Call it in an injection context.
 */
export function brnIndicatorPresence(surface: BrnIndicatorSurface): BrnIndicatorPresence {
	const destroyRef = inject(DestroyRef);
	const injector = inject(Injector);
	const changes = inject(ChangeDetectorRef);
	const time = new BrnTimeExecutor<BrnIndicatorTimeCommand>({
		destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			program.send(brnIndicatorPresenceWaitEnded(ended));
			changes.markForCheck();
		},
	});
	const run = (command: BrnIndicatorPresenceCommand): void => {
		switch (command.type) {
			case 'mount': {
				if (surface.kind === 'host') return;
				surface.container.createEmbeddedView(surface.template);
				changes.markForCheck();
				return;
			}
			case 'unmount': {
				if (surface.kind === 'slot') surface.container.clear();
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
							time.run({ type: 'after-animations', element: elementOf(surface), token: command.change });
						},
					},
					{ injector },
				);
				return;
			}
		}
	};
	const program = brnProgram<BrnIndicatorPresenceState, BrnIndicatorPresenceEvent, BrnIndicatorPresenceCommand, null>({
		initial: BRN_INITIAL_INDICATOR_PRESENCE,
		update: (state, event) => ({ ...nextBrnIndicatorPresenceState(state, event), result: null }),
		run,
	});
	return {
		state: program.state,
		attached: (shown) => {
			program.send({ type: 'attached', shown, keepMounted: keepsMounted(surface) });
		},
		keepMountedChanged: () => {
			program.send({ type: 'keep-mounted-input-changed', keepMounted: keepsMounted(surface) });
		},
		displayChanged: (shown) => {
			program.send({ type: 'display-changed', shown });
			changes.markForCheck();
		},
		destroyed: () => {
			program.send({ type: 'destroyed' });
		},
	};
}
