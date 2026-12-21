import type { BrnFormControlProgramState } from '@spartan-ng/brain/form-control-next';
import type { BrnSelectValueOwner } from './model/brn-select-model';

export function brnSelectValueOwner(state: BrnFormControlProgramState<unknown>): BrnSelectValueOwner {
	switch (state.kind) {
		case 'destroyed': {
			return 'self';
		}
		case 'configuring':
		case 'ready': {
			if (state.formWrite.kind === 'seen') return 'form';
			switch (state.owner.kind) {
				case 'form':
				case 'input-and-form': {
					return 'form';
				}
				case 'self':
				case 'input': {
					return 'self';
				}
			}
		}
	}
}
