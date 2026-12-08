import type { OutputEmitterRef } from '@angular/core';
import { brnCapturePointer, type BrnLayoutStorage, brnReleasePointer } from './brn-resizable-dom';
import type { BrnPanelResize } from './brn-resizable-panel';
import type { BrnResizableHandleRef } from './brn-resizable-token';
import type { BrnResizableCommand } from './model/brn-resizable-model';

export interface BrnResizableRunTarget {
	readonly dragStart: OutputEmitterRef<void>;
	readonly dragEnd: OutputEmitterRef<void>;
	readonly layoutChange: OutputEmitterRef<readonly number[]>;
	readonly layoutChanged: OutputEmitterRef<readonly number[]>;
	storageKey(): string | null;
	storage(): BrnLayoutStorage;
	panels(): readonly { panelId(): string; readonly resized: OutputEmitterRef<BrnPanelResize> }[];
}

export function brnRunResizableCommand(
	command: BrnResizableCommand<BrnResizableHandleRef>,
	target: BrnResizableRunTarget,
): void {
	switch (command.type) {
		case 'capture-pointer': {
			brnCapturePointer(command.handle.element, command.pointerId);
			return;
		}
		case 'release-pointer': {
			brnReleasePointer(command.handle.element, command.pointerId);
			return;
		}
		case 'focus-handle': {
			command.handle.element.focus();
			return;
		}
		case 'drag-started': {
			target.dragStart.emit();
			return;
		}
		case 'drag-ended': {
			target.dragEnd.emit();
			return;
		}
		case 'consume-event': {
			return;
		}
		case 'report-layout': {
			target.layoutChange.emit(command.values);
			return;
		}
		case 'complete-layout': {
			target.layoutChanged.emit(command.values);
			const key = target.storageKey();
			if (key !== null) target.storage().setItem(key, JSON.stringify(command.layout));
			return;
		}
		case 'panel-resized': {
			const panel = target.panels().find((candidate) => candidate.panelId() === command.panelId);
			panel?.resized.emit({ id: command.panelId, size: command.size, previous: command.previous });
			return;
		}
	}
}
