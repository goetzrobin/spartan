import { Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnComboboxPartListEvent, nextBrnComboboxPartList } from './model/brn-combobox-part-list';

export interface BrnComboboxPart {
	readonly element: HTMLElement;
}

function partList() {
	const program = brnProgram<readonly BrnComboboxPart[], BrnComboboxPartListEvent<BrnComboboxPart>, never, null>({
		initial: [],
		update: nextBrnComboboxPartList,
		run: () => undefined,
	});
	return {
		register: (part: BrnComboboxPart): (() => void) => {
			program.send({ type: 'part-registered', part });
			return () => {
				program.send({ type: 'part-unregistered', part });
			};
		},
		inPageOrder: (): readonly BrnComboboxPart[] => [...untracked(program.state)].sort(byPageOrder),
	};
}

function byPageOrder(a: BrnComboboxPart, b: BrnComboboxPart): number {
	const position = a.element.compareDocumentPosition(b.element);
	if ((position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0) return -1;
	return (position & Node.DOCUMENT_POSITION_PRECEDING) === 0 ? 0 : 1;
}

@Injectable()
export class BrnComboboxPartsRegistry {
	public readonly triggers = partList();
	public readonly chips = partList();
}
