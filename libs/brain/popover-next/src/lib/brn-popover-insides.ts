import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	brnProgram,
	brnRegistered,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core';

export class BrnPopoverInsides {
	private readonly _program = brnProgram<
		BrnRegistrations<HTMLElement>,
		BrnRegistrationsEvent<HTMLElement>,
		never,
		null
	>({ initial: BRN_NO_REGISTRATIONS, update: nextBrnRegistrations, run: () => undefined });

	public register(element: HTMLElement): () => void {
		this._program.send({ type: 'registered', item: element });
		return () => {
			this._program.send({ type: 'unregistered', item: element });
		};
	}

	public with(elements: readonly HTMLElement[]): readonly HTMLElement[] {
		return [...elements, ...brnRegistered(this._program.state())];
	}
}
