import { Injectable, computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_COMBOBOX_NO_GROUP,
	type BrnComboboxGroupElementEvent,
	type BrnComboboxGroupElementState,
	nextBrnComboboxGroupElement,
} from './model/brn-combobox-group-element';

@Injectable()
export class BrnComboboxGroupRegistry {
	private readonly _program = brnProgram<
		BrnComboboxGroupElementState<HTMLElement>,
		BrnComboboxGroupElementEvent<HTMLElement>,
		never,
		null
	>({
		initial: BRN_COMBOBOX_NO_GROUP,
		update: nextBrnComboboxGroupElement,
		run: () => undefined,
	});

	public readonly element = computed(() => {
		const state = this._program.state();
		return state.kind === 'registered' ? state.element : null;
	});

	public register(element: HTMLElement): () => void {
		this._program.send({ type: 'group-registered', element });
		return () => {
			this._program.send({ type: 'group-unregistered', element });
		};
	}
}
