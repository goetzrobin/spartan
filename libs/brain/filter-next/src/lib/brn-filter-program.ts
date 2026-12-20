import { brnProgram, type BrnHighlightReason, type BrnPointerType, type BrnSequenceMove } from '@spartan-ng/brain/core';
import {
	brnInitialFilterState,
	type BrnFilterAnchor,
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEntry,
	type BrnFilterEvent,
	type BrnFilterGroup,
	type BrnFilterKeyResult,
	type BrnFilterMatching,
	type BrnFilterModality,
	type BrnFilterPointerExit,
	type BrnFilterState,
} from './model/brn-filter-model';
import { nextBrnFilterState } from './model/brn-filter-steps';

export interface BrnFilterProgramHost<Key> {
	readonly matching: BrnFilterMatching;
	context(): BrnFilterContext;
	run(command: BrnFilterCommand<Key>): void;
}

export class BrnFilterProgram<Key> {
	private readonly _program;
	public readonly state;

	constructor(host: BrnFilterProgramHost<Key>) {
		this._program = brnProgram<BrnFilterState<Key>, BrnFilterEvent<Key>, BrnFilterCommand<Key>, BrnFilterKeyResult>({
			initial: brnInitialFilterState<Key>('', host.matching),
			update: (state, event) => nextBrnFilterState(state, event, host.context()),
			run: (command) => {
				host.run(command);
			},
		});
		this.state = this._program.state;
	}

	public listed(entries: readonly BrnFilterEntry<Key>[], groups: readonly BrnFilterGroup[]): void {
		this._program.send({ type: 'items-input-changed', entries, groups });
	}

	public opened(modality: BrnFilterModality, anchor: BrnFilterAnchor<Key>): void {
		this._program.send({ type: 'popup-opened', modality, anchor });
	}

	public closed(): void {
		this._program.send({ type: 'popup-closed' });
	}

	public hidden(): void {
		this._program.send({ type: 'popup-hidden' });
	}

	public itemHovered(key: Key, pointerType: BrnPointerType, moved: boolean): void {
		this._program.send({ type: 'item-hovered', key, pointerType, moved });
	}

	public itemsLeft(pointerType: BrnPointerType, to: BrnFilterPointerExit): void {
		this._program.send({ type: 'items-left', pointerType, to });
	}

	public highlight(key: Key | null, reason: BrnHighlightReason): void {
		this._program.send({ type: 'highlight-requested', key, reason });
	}

	public move(move: BrnSequenceMove): void {
		this._program.send({ type: 'move-requested', move });
	}

	public destroyed(): void {
		this._program.send({ type: 'destroyed' });
	}
}
