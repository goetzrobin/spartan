import type { OutputEmitterRef } from '@angular/core';
import { brnAssignLabelId, brnLabelOf, brnLabelRef, brnMarkLabel, brnUnmarkLabel } from './brn-form-control-dom';
import type {
	BrnFormControlChangeDetails,
	BrnFormControlProgramCommand,
	BrnFormControlProgramEvent,
} from './brn-form-control-token';

export interface BrnFormControlRunTarget<Value> {
	readonly host: HTMLElement;
	readonly document: Document;
	readonly browser: boolean;
	readonly valueChange: OutputEmitterRef<Value>;
	readonly valueChangeDetails: OutputEmitterRef<BrnFormControlChangeDetails<Value>>;
	readonly touched: OutputEmitterRef<void>;
	controlId(): string;
	relay(value: Value, cause: Event | null): void;
	relayValue(value: Value): void;
	relayDisabled(disabled: boolean): void;
	afterRender(callback: () => void): void;
	send(event: BrnFormControlProgramEvent<Value>): void;
}

export function brnRunFormControlCommand<Value>(
	command: BrnFormControlProgramCommand<Value>,
	target: BrnFormControlRunTarget<Value>,
): void {
	switch (command.type) {
		case 'announce-change': {
			try {
				target.valueChangeDetails.emit({
					value: command.value,
					event: command.cause,
					reason: 'none',
					cancel: () => {
						target.send({ type: 'change-canceled', id: command.id });
					},
				});
			} finally {
				target.send({ type: 'change-announced', id: command.id });
			}
			return;
		}
		case 'emit-change': {
			target.valueChange.emit(command.value);
			return;
		}
		case 'relay-change': {
			target.relay(command.value, command.cause);
			return;
		}
		case 'relay-disabled': {
			target.relayDisabled(command.disabled);
			return;
		}
		case 'relay-value': {
			target.relayValue(command.value);
			return;
		}
		case 'report-change': {
			command.listener(command.value);
			return;
		}
		case 'emit-touched': {
			target.touched.emit();
			return;
		}
		case 'report-touched': {
			command.listener();
			return;
		}
		case 'await-render': {
			target.afterRender(() => {
				target.send({ type: 'rendered' });
			});
			return;
		}
		case 'resolve-label': {
			if (!target.browser) return;
			const label = brnLabelOf(target.host, target.document, target.controlId());
			target.send({
				type: 'label-resolved',
				label: label === null ? null : brnLabelRef(label, target.controlId()),
			});
			return;
		}
		case 'assign-label-id': {
			brnAssignLabelId(brnLabelOf(target.host, target.document, target.controlId()), command.id);
			return;
		}
		case 'mark-label': {
			brnMarkLabel(target.document, command.id, command.disabled);
			return;
		}
		case 'unmark-label': {
			brnUnmarkLabel(target.document, command.id, command.generated);
			return;
		}
	}
}
