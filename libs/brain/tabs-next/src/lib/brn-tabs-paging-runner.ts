import { afterNextRender, type DestroyRef, type Injector, type OutputEmitterRef } from '@angular/core';
import type { BrnMs, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import {
	brnResetTabsPagingScroll,
	brnTabsPagingElementsOf,
	brnTabsPagingLabelOf,
	brnTabsPagingMetricsOf,
} from './brn-tabs-paging-dom';
import type { BrnTabsPagingCommand, BrnTabsPagingEvent } from './model/brn-tabs-paging-model';

export interface BrnTabsPagingTimeCommand {
	readonly type: 'after-delay';
	readonly delay: BrnMs;
	readonly token: number;
}

export interface BrnTabsPagingRunTarget {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly host: HTMLElement;
	readonly time: BrnTimeExecutor<BrnTabsPagingTimeCommand>;
	readonly selectFocusedIndex: OutputEmitterRef<number>;
	readonly indexFocused: OutputEmitterRef<number>;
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
				if (elements === null) return;
				target.send({ type: 'track-measured', metrics: brnTabsPagingMetricsOf(elements, target.direction()) });
			});
			return;
		}
		case 'measure-label': {
			rendered(target, () => {
				const elements = brnTabsPagingElementsOf(target.host);
				if (elements === null || !command.label.isConnected) return;
				const direction = target.direction();
				brnResetTabsPagingScroll(elements.viewport, direction);
				target.send({
					type: 'label-measured',
					label: brnTabsPagingLabelOf(command.label, elements.content, direction),
					metrics: brnTabsPagingMetricsOf(elements, direction),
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
		case 'emit-index-focused': {
			target.indexFocused.emit(command.index);
			return;
		}
		case 'emit-select-focused': {
			target.selectFocusedIndex.emit(command.index);
			return;
		}
	}
}
