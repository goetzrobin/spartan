import { Injectable, computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_COMBOBOX_NO_GROUPS,
	type BrnComboboxGroupElementsEvent,
	type BrnComboboxGroupElementsState,
	brnComboboxFirstGroup,
	nextBrnComboboxGroupElements,
} from './model/brn-combobox-group-elements';

@Injectable()
export class BrnComboboxGroupRegistry {
	private readonly _program = brnProgram<
		BrnComboboxGroupElementsState<HTMLElement>,
		BrnComboboxGroupElementsEvent<HTMLElement>,
		never,
		null
	>({
		initial: BRN_COMBOBOX_NO_GROUPS,
		update: nextBrnComboboxGroupElements,
		run: () => undefined,
	});

	public readonly element = computed(() => brnComboboxFirstGroup(this._program.state()));

	public register(element: HTMLElement): () => void {
		this._program.send({ type: 'group-registered', element });
		return () => {
			this._program.send({ type: 'group-unregistered', element });
		};
	}
}
