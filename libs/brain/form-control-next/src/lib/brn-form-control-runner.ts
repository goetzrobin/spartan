import type { OutputEmitterRef } from '@angular/core';
import { brnAssignLabelId, brnLabelOf, brnLabelRef, brnMarkLabel, brnUnmarkLabel } from './brn-form-control-dom';
import type {
	BrnFormControlChangeDetails,
	BrnFormControlGovernor,
	BrnFormControlProgramCommand,
	BrnFormControlProgramEvent,
} from './brn-form-control-token';
import type { BrnFormControlChangeReason, BrnFormControlSettle } from './model/brn-form-control-model';

export interface BrnFormControlRunTarget<Value> {
	readonly host: HTMLElement;
	readonly document: Document;
	readonly browser: boolean;
	readonly valueChange: OutputEmitterRef<Value>;
	readonly valueChangeDetails: OutputEmitterRef<BrnFormControlChangeDetails<Value>>;
	readonly touched: OutputEmitterRef<void>;
	controlId(): string;
	fieldLabelId(): string | null;
	governor(): BrnFormControlGovernor<Value> | null;
	fieldValueReported(value: Value): void;
	fieldDisabledReported(disabled: boolean): void;
	fieldUnfocused(): void;
	fieldBlurred(): void;
	afterRender(callback: () => void): void;
	send(event: BrnFormControlProgramEvent<Value>): void;
}

function brnGovernChange<Value>(
	governor: BrnFormControlGovernor<Value> | null,
	value: Value,
	reason: BrnFormControlChangeReason,
	cause: Event,
	settle: BrnFormControlSettle,
): void {
	if (governor === null) settle('refused');
	else governor.propose(value, reason, cause, settle);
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
					reason: command.reason,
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
		case 'govern-change': {
			try {
				brnGovernChange(target.governor(), command.value, command.reason, command.cause, (outcome) => {
					target.send({ type: 'change-governed', id: command.id, outcome });
				});
			} catch (error) {
				target.send({ type: 'change-governed', id: command.id, outcome: 'refused' });
				throw error;
			}
			return;
		}
		case 'settle-proposal': {
			command.settle(command.outcome);
			return;
		}
		case 'relay-value': {
			target.governor()?.valueChanged(command.value, command.source);
			return;
		}
		case 'relay-form-written': {
			target.governor()?.formWritten(command.value);
			return;
		}
		case 'relay-disabled': {
			target.governor()?.disabledChanged(command.disabled);
			return;
		}
		case 'relay-readonly': {
			target.governor()?.readonlyChanged?.(command.readonly);
			return;
		}
		case 'await-field-render': {
			target.afterRender(() => {
				target.send({ type: 'field-render-passed' });
			});
			return;
		}
		case 'await-owner-render': {
			target.afterRender(() => {
				target.send({ type: 'owner-render-passed', id: command.id });
			});
			return;
		}
		case 'report-field-value': {
			target.fieldValueReported(command.value);
			return;
		}
		case 'report-field-disabled': {
			target.fieldDisabledReported(command.disabled);
			return;
		}
		case 'report-field-unfocused': {
			target.fieldUnfocused();
			return;
		}
		case 'report-field-blurred': {
			target.fieldBlurred();
			return;
		}
		case 'report-change': {
			try {
				command.listener(command.value);
			} catch (error) {
				target.send({ type: 'change-reported', id: command.id, write: 'failed' });
				throw error;
			}
			target.send({ type: 'change-reported', id: command.id, write: 'written' });
			return;
		}
		case 'release-held-write': {
			target.send({ type: 'held-write-released', value: command.value });
			return;
		}
		case 'release-told': {
			target.send({ type: 'told-released', told: command.told });
			return;
		}
		case 'resume-queue': {
			target.send({ type: 'queue-resumed' });
			return;
		}
		case 'answer-waiting-change': {
			target.send({ type: 'waiting-change-due' });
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
				fieldLabelId: target.fieldLabelId(),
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
