import { computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_LABELABLE, type BrnLabelableRef } from './brn-field-token';
import {
	brnLabelableControlId,
	type BrnLabelableEvent,
	brnLabelableInitial,
	brnLabelableLabelId,
	brnLabelableMessageIds,
	type BrnLabelableResult,
	type BrnLabelableScope,
	type BrnLabelableState,
	nextBrnLabelableState,
} from './model/brn-labelable-model';

const NO_IDS: readonly string[] = [];

export function brnLabelableCell(scope: BrnLabelableScope): BrnLabelableRef {
	const parent = inject(BRN_LABELABLE, { optional: true, skipSelf: true });
	const program = brnProgram<BrnLabelableState, BrnLabelableEvent, never, BrnLabelableResult>({
		initial: brnLabelableInitial(scope),
		update: nextBrnLabelableState,
		run: () => undefined,
	});
	return {
		controlId: computed(() => brnLabelableControlId(program.state())),
		labelId: computed(() => brnLabelableLabelId(program.state())),
		messageIds: computed(() => [...(parent?.messageIds() ?? NO_IDS), ...brnLabelableMessageIds(program.state())]),
		send: (event) => {
			program.send(event);
		},
	};
}
