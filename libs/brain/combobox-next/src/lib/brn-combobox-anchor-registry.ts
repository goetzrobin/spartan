import { Injectable } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_COMBOBOX_NO_ANCHORS,
	type BrnComboboxAnchorElementsEvent,
	type BrnComboboxAnchorElementsState,
	type BrnComboboxAnchorRole,
	brnComboboxAnchorOf,
	nextBrnComboboxAnchorElements,
} from './model/brn-combobox-anchor-elements';
import type { BrnComboboxInputPlacement } from './model/brn-combobox-model';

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

	public anchor(placement: BrnComboboxInputPlacement): HTMLElement | null {
		return brnComboboxAnchorOf(this._program.state(), placement);
	}

	public register(element: HTMLElement, role: BrnComboboxAnchorRole): () => void {
		const anchor = { element, role };
		this._program.send({ type: 'element-registered', anchor });
		return () => {
			this._program.send({ type: 'element-unregistered', anchor });
		};
	}
}
