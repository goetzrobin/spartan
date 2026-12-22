import { Injectable, computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_COMBOBOX_NO_ANCHORS,
	type BrnComboboxAnchorElementsEvent,
	type BrnComboboxAnchorElementsState,
	type BrnComboboxAnchorRole,
	brnComboboxAnchorOf,
	nextBrnComboboxAnchorElements,
} from './model/brn-combobox-anchor-elements';

@Injectable()
export class BrnComboboxAnchorRegistry {
	private readonly _program = brnProgram<
		BrnComboboxAnchorElementsState<HTMLElement>,
		BrnComboboxAnchorElementsEvent<HTMLElement>,
		never,
		null
	>({
		initial: BRN_COMBOBOX_NO_ANCHORS,
		update: nextBrnComboboxAnchorElements,
		run: () => undefined,
	});

	public readonly anchor = computed(() => brnComboboxAnchorOf(this._program.state(), 'anchor'));
	public readonly inputGroup = computed(() => brnComboboxAnchorOf(this._program.state(), 'input-group'));

	public register(element: HTMLElement, role: BrnComboboxAnchorRole): () => void {
		const anchor = { element, role };
		this._program.send({ type: 'anchor-registered', anchor });
		return () => {
			this._program.send({ type: 'anchor-unregistered', anchor });
		};
	}
}
