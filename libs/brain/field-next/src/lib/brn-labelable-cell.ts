import { computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BRN_LABELABLE, type BrnFieldRef, type BrnLabelableRef } from './brn-field-token';
import { brnFieldErrorShown } from './model/brn-field-errors';
import { brnFieldDisabledFor, type BrnFieldScope } from './model/brn-field-scope';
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

export function brnLabelableCell(
	scope: BrnLabelableScope,
	field: () => BrnFieldRef | null,
	disabledScope: () => BrnFieldScope,
): BrnLabelableRef {
	const parent = inject(BRN_LABELABLE, { optional: true, skipSelf: true });
	const program = brnProgram<BrnLabelableState, BrnLabelableEvent, never, BrnLabelableResult>({
		initial: brnLabelableInitial(scope),
		update: nextBrnLabelableState,
		run: () => undefined,
	});
	const own = computed(() => {
		const owner = field();
		return brnLabelableMessageIds(program.state(), (match) =>
			owner === null
				? match === true
				: brnFieldErrorShown(
						owner.validity(),
						match,
						brnFieldDisabledFor(owner.state(), owner.context(), disabledScope()),
						owner.formErrors(),
					),
		);
	});
	return {
		controlId: computed(() => brnLabelableControlId(program.state())),
		labelId: computed(() => brnLabelableLabelId(program.state())),
		messageIds: computed(() => [...(parent?.messageIds() ?? NO_IDS), ...own()]),
		send: (event) => {
			program.send(event);
		},
	};
}
