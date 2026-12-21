import { afterNextRender, type Injector, type OutputEmitterRef } from '@angular/core';
import type { BrnHighlightReason } from '@spartan-ng/brain/core';
import type { BrnFilterCommand, BrnFilterProgram } from '@spartan-ng/brain/filter-next';
import type { BrnCommandItemRef } from './brn-command-token';
import type {
	BrnCommandCommand,
	BrnCommandEvent,
	BrnCommandSearchReason,
	BrnCommandSelectReason,
} from './model/brn-command-model';

export interface BrnCommandSearchChangeDetails {
	readonly value: string;
	readonly reason: BrnCommandSearchReason;
}

export interface BrnCommandValueChangeDetails {
	readonly value: string | null;
	readonly reason: BrnHighlightReason;
}

export interface BrnCommandSelectDetails {
	readonly value: string;
	readonly reason: BrnCommandSelectReason;
}

export interface BrnCommandRunTarget {
	readonly list: BrnFilterProgram<string>;
	readonly browser: boolean;
	readonly searchChange: OutputEmitterRef<string>;
	readonly searchChangeDetails: OutputEmitterRef<BrnCommandSearchChangeDetails>;
	readonly valueChange: OutputEmitterRef<string | null>;
	readonly valueChangeDetails: OutputEmitterRef<BrnCommandValueChangeDetails>;
	readonly injector: Injector;
	item(key: string): BrnCommandItemRef | null;
	itemKeys(): readonly string[];
	textOf(key: string): string | null;
	send(event: BrnCommandEvent): void;
}

export function brnRunCommandCommand(command: BrnCommandCommand, target: BrnCommandRunTarget): void {
	switch (command.type) {
		case 'move-highlight': {
			target.list.move(command.move);
			return;
		}
		case 'highlight-item': {
			target.list.highlight(command.key, command.reason);
			return;
		}
		case 'hover-item': {
			target.list.itemHovered(command.key, command.pointerType, true);
			return;
		}
		case 'select-item': {
			const value = target.textOf(command.key);
			if (value !== null) target.item(command.key)?.reportSelected(value, command.reason);
			return;
		}
		case 'accept-search': {
			target.list.valueChanged(command.value);
			target.list.accepted(command.value, command.reason);
			target.searchChange.emit(command.value);
			target.searchChangeDetails.emit({ value: command.value, reason: command.reason });
			return;
		}
		case 'apply-search': {
			target.list.valueChanged(command.value);
			return;
		}
		case 'notify-form-change': {
			command.listener(command.value);
			return;
		}
		case 'notify-form-touch': {
			command.listener();
			return;
		}
		case 'await-render': {
			afterNextRender(
				() => {
					target.send({ type: 'render-passed' });
				},
				{ injector: target.injector },
			);
			return;
		}
		case 'order-items': {
			target.list.itemsOrdered(target.itemKeys());
			return;
		}
	}
}

export function brnRunCommandListCommand(command: BrnFilterCommand<string>, target: BrnCommandRunTarget): void {
	switch (command.type) {
		case 'propose-value': {
			target.send({ type: 'search-proposed', value: command.value, reason: command.reason });
			return;
		}
		case 'report-highlight': {
			const value = command.key === null ? null : target.textOf(command.key);
			target.valueChange.emit(value);
			target.valueChangeDetails.emit({ value, reason: command.reason });
			return;
		}
		case 'scroll-into-view': {
			if (target.browser) target.item(command.key)?.element.scrollIntoView({ block: 'nearest' });
			return;
		}
		case 'focus-input':
		case 'activate-item':
		case 'release-item': {
			return;
		}
	}
}
