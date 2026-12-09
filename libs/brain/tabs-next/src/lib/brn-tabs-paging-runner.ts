import { afterNextRender, type DestroyRef, type Injector } from '@angular/core';
import type { BrnMs, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import { brnWatchTabsPointerEnd } from './brn-tabs-dom';
import {
	brnResetTabsPagingScroll,
	brnTabsPagingElementsOf,
	brnTabsPagingLabelOf,
	brnTabsPagingMetricsOf,
} from './brn-tabs-paging-dom';
import type { BrnTabsPagingOutputs } from './brn-tabs-token';
import type { BrnTabsPagingCommand, BrnTabsPagingEvent } from './model/brn-tabs-paging-model';

export interface BrnTabsPagingTimeCommand {
	readonly type: 'after-delay';
	readonly delay: BrnMs;
	readonly token: number;
}

export interface BrnTabsPagingRunTarget {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly document: Document;
	readonly host: HTMLElement;
	readonly time: BrnTimeExecutor<BrnTabsPagingTimeCommand>;
	outputs(): BrnTabsPagingOutputs;
	direction(): BrnTextDirection;
	send(event: BrnTabsPagingEvent<HTMLElement>): void;
}

function rendered(target: BrnTabsPagingRunTarget, then: () => void): void {
	if (target.destroyRef.destroyed) return;
	afterNextRender({ mixedReadWrite: then }, { injector: target.injector });
}

export function brnRunTabsPagingCommand(
	command: BrnTabsPagingCommand<HTMLElement>,
	target: BrnTabsPagingRunTarget,
): void {
	switch (command.type) {
		case 'measure-track': {
			rendered(target, () => {
				const elements = brnTabsPagingElementsOf(target.host);
				target.send({
					type: 'track-measured',
					metrics: elements === null ? null : brnTabsPagingMetricsOf(elements, target.direction()),
				});
			});
			return;
		}
		case 'reset-native-scroll': {
			rendered(target, () => {
				const elements = brnTabsPagingElementsOf(target.host);
				if (elements !== null) brnResetTabsPagingScroll(elements.viewport, target.direction());
			});
			return;
		}
		case 'measure-label': {
			rendered(target, () => {
				const elements = brnTabsPagingElementsOf(target.host);
				const direction = target.direction();
				target.send({
					type: 'label-measured',
					label:
						elements === null || !command.label.isConnected
							? null
							: brnTabsPagingLabelOf(command.label, elements.content, direction),
					metrics: elements === null ? null : brnTabsPagingMetricsOf(elements, direction),
				});
			});
			return;
		}
		case 'await-hold': {
			target.time.run({ type: 'after-delay', delay: command.delay, token: command.hold });
			return;
		}
		case 'cancel-hold': {
			target.time.cancel(command.hold);
			return;
		}
		case 'watch-pointer-end': {
			brnWatchTabsPointerEnd(target.document, target.destroyRef, () => {
				target.send({ type: 'pointer-ended', hold: command.hold });
			});
			return;
		}
		case 'emit-index-focused': {
			target.outputs().indexFocused.emit(command.index);
			return;
		}
		case 'emit-select-focused': {
			target.outputs().selectFocusedIndex.emit(command.index);
			return;
		}
	}
}
