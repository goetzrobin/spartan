import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnHoverAreasState, brnRegisteredAreas, nextBrnHoverAreas } from './model/brn-popover-hover-areas';

const BRN_NO_INSIDES: BrnHoverAreasState<HTMLElement> = { kind: 'none' };

export class BrnPopoverInsides {
	private readonly _program = brnProgram({ initial: BRN_NO_INSIDES, update: nextBrnHoverAreas, run: () => undefined });

	public register(element: HTMLElement): () => void {
		this._program.send({ type: 'area-added', element });
		return () => {
			this._program.send({ type: 'area-removed', element });
		};
	}

	public with(elements: readonly HTMLElement[]): readonly HTMLElement[] {
		return [...elements, ...brnRegisteredAreas(this._program.state())];
	}
}
