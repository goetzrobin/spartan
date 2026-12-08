import type { OutputEmitterRef } from '@angular/core';
import { brnEnsureLabelId, brnLabelOf, brnMarkLabel } from './brn-form-control-dom';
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
	send(event: BrnFormControlProgramEvent<Value>): void;
}

export function brnRunFormControlCommand<Value>(
	command: BrnFormControlProgramCommand<Value>,
	target: BrnFormControlRunTarget<Value>,
): void {
	switch (command.type) {
		case 'announce-change': {
			target.valueChangeDetails.emit({
				value: command.value,
				event: command.cause,
				reason: 'none',
				cancel: () => {
					target.send({ type: 'change-canceled', id: command.id });
				},
			});
			target.send({ type: 'change-announced', id: command.id });
			return;
		}
		case 'emit-change': {
			target.valueChange.emit(command.value);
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
		case 'resolve-label': {
			if (!target.browser) return;
			const label = brnLabelOf(target.host, target.document, target.controlId());
			target.send({
				type: 'label-resolved',
				labelId: label === null ? null : brnEnsureLabelId(label, target.controlId()),
			});
			return;
		}
		case 'mark-label': {
			if (!target.browser) return;
			const label = brnLabelOf(target.host, target.document, target.controlId());
			if (label !== null) brnMarkLabel(label, command.disabled);
			return;
		}
	}
}
