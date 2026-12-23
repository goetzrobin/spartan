import { BRN_NO_REGISTRATIONS, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnInside,
	type BrnInsideDuring,
	type BrnInsidesState,
	brnInsidesDuring,
	nextBrnInsides,
} from './model/brn-popover-insides';

const BRN_NO_INSIDES: BrnInsidesState<HTMLElement> = BRN_NO_REGISTRATIONS;

export class BrnPopoverInsides {
	private readonly _program = brnProgram({ initial: BRN_NO_INSIDES, update: nextBrnInsides, run: () => undefined });

	public register(element: HTMLElement, during: BrnInsideDuring): () => void {
		const inside: BrnInside<HTMLElement> = { element, during };
		this._program.send({ type: 'inside-added', inside });
		return () => {
			this._program.send({ type: 'inside-removed', inside });
		};
	}

	public with(elements: readonly HTMLElement[]): readonly HTMLElement[] {
		return [...elements, ...brnInsidesDuring(this._program.state(), 'press-and-focus')];
	}

	public pressOnly(): readonly HTMLElement[] {
		return brnInsidesDuring(this._program.state(), 'press');
	}
}
