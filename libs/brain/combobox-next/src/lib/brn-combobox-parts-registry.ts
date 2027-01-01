import { Injectable, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnComboboxPartListEvent, nextBrnComboboxPartList } from './model/brn-combobox-part-list';

export function brnComboboxListId(contentId: string): string {
	return `${contentId}-list`;
}

export interface BrnComboboxPart {
	readonly element: HTMLElement;
}

export interface BrnComboboxListPart extends BrnComboboxPart {
	listId(): string;
}

export interface BrnComboboxTriggerPart extends BrnComboboxPart {
	renamed(): void;
}

function partList<Part extends BrnComboboxPart>() {
	const program = brnProgram<readonly Part[], BrnComboboxPartListEvent<Part>, never, null>({
		initial: [],
		update: nextBrnComboboxPartList,
		run: () => undefined,
	});
	return {
		register: (part: Part): (() => void) => {
			program.send({ type: 'part-registered', part });
			return () => {
				program.send({ type: 'part-unregistered', part });
			};
		},
		latest: (): Part | null => program.state().at(-1) ?? null,
		inPageOrder: (): readonly Part[] => [...untracked(program.state)].sort(byPageOrder),
	};
}

function byPageOrder(a: BrnComboboxPart, b: BrnComboboxPart): number {
	const position = a.element.compareDocumentPosition(b.element);
	if ((position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0) return -1;
	return (position & Node.DOCUMENT_POSITION_PRECEDING) === 0 ? 0 : 1;
}

@Injectable()
export class BrnComboboxPartsRegistry {
	public readonly triggers = partList<BrnComboboxTriggerPart>();
	public readonly chips = partList<BrnComboboxPart>();
	public readonly lists = partList<BrnComboboxListPart>();

	public listIdIn(contentId: string): string {
		return this.lists.latest()?.listId() ?? brnComboboxListId(contentId);
	}
}
