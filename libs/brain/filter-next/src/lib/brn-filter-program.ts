import { brnProgram, type BrnHighlightReason, type BrnPointerType, type BrnSequenceMove } from '@spartan-ng/brain/core';
import {
	brnInitialFilterState,
	type BrnFilterAnchor,
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEntry,
	type BrnFilterEvent,
	type BrnFilterGroup,
	type BrnFilterGroupKey,
	type BrnFilterKeyResult,
	type BrnFilterMatching,
	type BrnFilterModality,
	type BrnFilterPointerExit,
	type BrnFilterState,
	type BrnFilterValueChangeReason,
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

	public itemRegistered(entry: BrnFilterEntry<Key>): void {
		this._program.send({ type: 'item-registered', entry });
	}

	public itemChanged(entry: BrnFilterEntry<Key>): void {
		this._program.send({ type: 'item-changed', entry });
	}

	public itemRemoved(key: Key): void {
		this._program.send({ type: 'item-removed', key });
	}

	public itemsOrdered(keys: readonly Key[]): void {
		this._program.send({ type: 'items-ordered', keys });
	}

	public groupRegistered(group: BrnFilterGroup): void {
		this._program.send({ type: 'group-registered', group });
	}

	public groupRemoved(key: BrnFilterGroupKey): void {
		this._program.send({ type: 'group-removed', key });
	}

	public matchingChanged(matching: BrnFilterMatching): void {
		this._program.send({ type: 'matching-input-changed', matching });
	}

	public inputEdited(value: string, composing: boolean): void {
		this._program.send({ type: 'input-edited', value, composing });
	}

	public compositionEnded(value: string): void {
		this._program.send({ type: 'composition-ended', value });
	}

	public valueChanged(value: string): void {
		this._program.send({ type: 'value-changed', value });
	}

	public accepted(value: string, reason: BrnFilterValueChangeReason): void {
		this._program.send({ type: 'change-accepted', value, reason });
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
