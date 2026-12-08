import { afterNextRender, type DestroyRef, type Injector, isDevMode } from '@angular/core';
import { type BrnMs, brnMs } from '@spartan-ng/brain/core';
import type { BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import {
	BRN_COLLAPSIBLE_KEPT_MOUNTED,
	brnMeasureCollapsibleNatural,
	brnMeasureCollapsiblePanel,
	brnRehideCollapsiblePanel,
	brnRestoreCollapsibleStyles,
	brnRevealCollapsiblePanel,
	brnSuppressCollapsibleAnimation,
} from './brn-collapsible-dom';
import type {
	BrnCollapsibleChangeDetails,
	BrnCollapsibleEffect,
	BrnCollapsibleMessage,
	BrnCollapsiblePanelRef,
} from './brn-collapsible-token';
import type {
	BrnCollapsibleAnimationsWait,
	BrnCollapsibleDelayWait,
	BrnCollapsibleFrameWait,
	BrnCollapsibleWait,
} from './model/brn-collapsible-model';

export const BRN_COLLAPSIBLE_REVEAL_DECISION = brnMs(0);

export type BrnCollapsibleTimeCommand =
	| { readonly type: 'after-frame'; readonly token: BrnCollapsibleWait<BrnCollapsibleFrameWait> }
	| {
			readonly type: 'after-delay';
			readonly delay: BrnMs;
			readonly token: BrnCollapsibleWait<BrnCollapsibleDelayWait>;
	  }
	| {
			readonly type: 'after-animations';
			readonly element: HTMLElement | null;
			readonly token: BrnCollapsibleWait<BrnCollapsibleAnimationsWait>;
	  };

export interface BrnCollapsibleRunTarget {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly time: BrnTimeExecutor<BrnCollapsibleTimeCommand>;
	panel(): BrnCollapsiblePanelRef | null;
	send(event: BrnCollapsibleMessage): void;
	announce(details: BrnCollapsibleChangeDetails): void;
	emit(expanded: boolean): void;
}

function rendered(target: BrnCollapsibleRunTarget, then: () => void): void {
	if (target.destroyRef.destroyed) return;
	afterNextRender({ mixedReadWrite: then }, { injector: target.injector });
}

export function brnCollapsibleTimeEnded(
	ended: BrnTimeEnded<BrnCollapsibleTimeCommand>,
	target: BrnCollapsibleRunTarget,
): void {
	if (ended.command === 'after-animations' && ended.outcome === 'interrupted') {
		target.time.run({ type: 'after-animations', element: target.panel()?.element ?? null, token: ended.token });
		return;
	}
	target.send({ type: 'wait-ended', wait: ended.token });
}

export function brnRunCollapsibleCommand(command: BrnCollapsibleEffect, target: BrnCollapsibleRunTarget): void {
	switch (command.type) {
		case 'announce-change': {
			target.announce({
				expanded: command.expanded,
				reason: command.reason,
				event: command.source,
				cancel: () => {
					target.send({ type: 'change-cancelled', proposal: command.proposal });
				},
			});
			target.send({ type: 'change-announced', proposal: command.proposal });
			return;
		}
		case 'emit-change': {
			target.emit(command.expanded);
			return;
		}
		case 'mount-panel': {
			command.presence.mount();
			return;
		}
		case 'unmount-panel': {
			command.presence.unmount();
			return;
		}
		case 'measure-panel': {
			rendered(target, () => {
				const panel = target.panel();
				target.send(
					panel === null
						? { type: 'panel-missing', change: command.change }
						: {
								type: 'panel-measured',
								change: command.change,
								measurement: brnMeasureCollapsiblePanel(panel.element, command.purpose),
							},
				);
			});
			return;
		}
		case 'measure-natural': {
			rendered(target, () => {
				target.send({ type: 'natural-measured', size: brnMeasureCollapsibleNatural(command.panel.element) });
			});
			return;
		}
		case 'restore-styles': {
			brnRestoreCollapsibleStyles(command.panel.element, command.styles);
			return;
		}
		case 'suppress-animation': {
			target.send({
				type: 'animation-suppressed',
				panel: command.panel,
				restore: brnSuppressCollapsibleAnimation(command.panel.element),
			});
			return;
		}
		case 'reveal-panel': {
			brnRevealCollapsiblePanel(command.panel.element);
			return;
		}
		case 'rehide-panel': {
			brnRehideCollapsiblePanel(command.panel.element, command.startingStyle);
			return;
		}
		case 'await-frame': {
			target.time.run({ type: 'after-frame', token: command.wait });
			return;
		}
		case 'await-delay': {
			target.time.run({ type: 'after-delay', delay: BRN_COLLAPSIBLE_REVEAL_DECISION, token: command.wait });
			return;
		}
		case 'await-animations': {
			rendered(target, () => {
				target.time.run({
					type: 'after-animations',
					element: target.panel()?.element ?? null,
					token: command.wait,
				});
			});
			return;
		}
		case 'warn-kept-mounted': {
			if (isDevMode()) console.warn(BRN_COLLAPSIBLE_KEPT_MOUNTED);
			return;
		}
	}
}
