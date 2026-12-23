import {
	afterNextRender,
	type DestroyRef,
	type ErrorHandler,
	type Injector,
	isDevMode,
	type OutputEmitterRef,
} from '@angular/core';
import { brnOwnEvent, type BrnTimeEnded, type BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnMeasureTabsIndicator, brnWatchTabsPointerEnd } from './brn-tabs-dom';
import type {
	BrnTabsChangeDetails,
	BrnTabsDomParts,
	BrnTabsEffect,
	BrnTabsMessage,
	BrnTabsPanelRef,
	BrnTabsPresenceRef,
} from './brn-tabs-token';
import type { BrnTabsWait } from './model/brn-tabs-model';
import { brnTabsWaitEndEvent } from './model/brn-tabs-steps';

type Wait = BrnTabsWait<BrnTabsDomParts>;

export type BrnTabsTimeCommand =
	| { readonly type: 'after-frame'; readonly token: Wait }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: Wait };

export interface BrnTabsRunTarget {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly document: Document;
	readonly browser: boolean;
	readonly errors: ErrorHandler;
	readonly time: BrnTimeExecutor<BrnTabsTimeCommand>;
	readonly valueChange: OutputEmitterRef<unknown>;
	readonly valueChangeDetails: OutputEmitterRef<BrnTabsChangeDetails>;
	readonly tabActivated: OutputEmitterRef<unknown>;
	panelsOf(presence: BrnTabsPresenceRef): readonly BrnTabsPanelRef[];
	send(event: BrnTabsMessage): void;
	settle(): void;
}

function rendered(target: BrnTabsRunTarget, then: () => void): void {
	if (target.destroyRef.destroyed) return;
	afterNextRender({ mixedReadWrite: then }, { injector: target.injector });
}

function reported(target: BrnTabsRunTarget, emit: () => void): void {
	try {
		emit();
	} catch (error) {
		target.errors.handleError(error);
	}
}

function lostPanelsReported(target: BrnTabsRunTarget, presence: BrnTabsPresenceRef): void {
	for (const panel of target.panelsOf(presence)) target.send({ type: 'panel-removed', panel });
}

function ignored(): void {
	return undefined;
}

export const BRN_TABS_DEFAULT_VALUE_CHANGED =
	'BrnTabs: the defaultValue of uncontrolled tabs changed after they were initialized. ' +
	'The default value is read once, when the tabs are created. ' +
	'Fix: bind `[value]` to control the selected tab.';

export function brnTabsTimeEnded(ended: BrnTimeEnded<BrnTabsTimeCommand>, target: BrnTabsRunTarget): void {
	target.send(brnTabsWaitEndEvent(ended.token, ended.outcome));
}

export function brnRunTabsCommand(command: BrnTabsEffect, target: BrnTabsRunTarget): void {
	switch (command.type) {
		case 'ask-change': {
			reported(target, () => {
				target.valueChangeDetails.emit({
					value: command.value,
					reason: 'none',
					activationDirection: command.direction,
					event: command.source ?? brnOwnEvent(),
					cancel: () => {
						target.send({ type: 'change-cancelled', ask: command.ask });
					},
				});
			});
			target.send({ type: 'change-answered', ask: command.ask });
			return;
		}
		case 'announce-change': {
			reported(target, () => {
				target.valueChangeDetails.emit({
					value: command.value,
					reason: command.reason,
					activationDirection: 'none',
					event: brnOwnEvent(),
					cancel: ignored,
				});
			});
			reported(target, () => {
				target.valueChange.emit(command.value);
			});
			return;
		}
		case 'emit-value-change': {
			reported(target, () => {
				target.valueChange.emit(command.value);
			});
			return;
		}
		case 'emit-activated': {
			reported(target, () => {
				target.tabActivated.emit(command.value);
			});
			return;
		}
		case 'mark-active': {
			command.tab.markActive(command.active);
			return;
		}
		case 'announce-key-activation': {
			command.list.keyActivated(command.index);
			return;
		}
		case 'reveal-tab': {
			command.list.reveal(command.tab.element);
			return;
		}
		case 'warn-default-value-changed': {
			if (isDevMode()) console.error(BRN_TABS_DEFAULT_VALUE_CHANGED);
			return;
		}
		case 'settle-after-render': {
			rendered(target, () => {
				target.settle();
			});
			return;
		}
		case 'watch-pointer-end': {
			brnWatchTabsPointerEnd(target.document, target.destroyRef, () => {
				target.send({ type: 'pointer-ended', press: command.press });
			});
			return;
		}
		case 'queue-mount': {
			target.send({ type: 'mount-due', presence: command.presence });
			return;
		}
		case 'queue-unmount': {
			target.send({ type: 'unmount-due', presence: command.presence });
			return;
		}
		case 'mount-presence': {
			command.presence.mount();
			return;
		}
		case 'unmount-presence': {
			try {
				command.presence.unmount();
			} catch (error) {
				lostPanelsReported(target, command.presence);
				throw error;
			}
			return;
		}
		case 'await-frame': {
			if (target.browser) target.time.run({ type: 'after-frame', token: command.wait });
			else target.send({ type: 'wait-ended', wait: command.wait });
			return;
		}
		case 'await-animations': {
			if (!target.browser) {
				target.send({ type: 'wait-ended', wait: command.wait });
				return;
			}
			rendered(target, () => {
				target.time.run({
					type: 'after-animations',
					element: command.panel?.element ?? null,
					token: command.wait,
				});
			});
			return;
		}
		case 'measure-indicator': {
			rendered(target, () => {
				target.send({
					type: 'indicator-measured',
					tab: command.tab,
					list: command.list,
					box: brnMeasureTabsIndicator(command.list.element, command.tab.element),
				});
			});
			return;
		}
	}
}
