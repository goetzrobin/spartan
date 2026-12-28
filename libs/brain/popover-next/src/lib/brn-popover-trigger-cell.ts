import { computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnHandleRegistration, BrnHandleTrigger, BrnPopoverHandle } from './brn-popover-handle';
import { brnPressInput } from './brn-popover-inputs';
import type { BrnPressInput, BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnTriggerCellClick,
	type BrnTriggerCellCommand,
	type BrnTriggerCellEvent,
	type BrnTriggerCellState,
	type BrnTriggerRenamedBy,
	brnInitialTriggerCell,
	brnTriggerCellId,
	brnTriggerCellOwner,
	nextBrnTriggerCell,
} from './model/brn-popover-trigger-cell';

export type BrnTriggerCellOwner<Payload> = BrnPopoverHandle<Payload> | BrnPopoverHandle;

export type BrnTriggerCellEntry<Payload> = Omit<BrnHandleTrigger<Payload>, 'registeredAs'>;

type Owner<Payload> = BrnTriggerCellOwner<Payload>;

export class BrnPopoverTriggerCell<Payload = unknown> {
	private readonly _program = brnProgram<
		BrnTriggerCellState<Owner<Payload>, BrnHandleRegistration>,
		BrnTriggerCellEvent<Owner<Payload>, BrnHandleRegistration>,
		BrnTriggerCellCommand<Owner<Payload>, BrnHandleRegistration>,
		BrnTriggerCellClick
	>({
		initial: brnInitialTriggerCell(),
		update: nextBrnTriggerCell,
		run: (command) => {
			this._run(command);
		},
	});

	public readonly owner = computed(() => brnTriggerCellOwner(this._program.state()));
	public readonly id = computed(() => brnTriggerCellId(this._program.state()));
	public readonly lastInput = computed(() => this._program.state().lastInput);
	public readonly popover = computed(() => this.owner()?.target() ?? null);

	private readonly _entry: BrnHandleTrigger<Payload>;

	constructor(entry: BrnTriggerCellEntry<Payload>) {
		this._entry = { ...entry, registeredAs: () => this.id() };
	}

	public register(owner: Owner<Payload>, id: BrnTriggerId): void {
		this._program.send({ type: 'register', owner, id });
	}

	public rename(id: BrnTriggerId, by: BrnTriggerRenamedBy): void {
		this._program.send({ type: 'rename', id, by });
	}

	public payloadChanged(): void {
		this._program.send({ type: 'payload-changed' });
	}

	public unregister(): void {
		this._program.send({ type: 'unregister' });
	}

	public pointerDown(event: PointerEvent): void {
		this.pressedWith(brnPressInput(event));
	}

	public pressedWith(input: BrnPressInput): void {
		this._program.send({ type: 'pointer-down', input });
	}

	/** A screen reader press reached the trigger: the trigger handles it at its pointerdown. */
	public virtualPressed(): void {
		this._program.send({ type: 'virtual-press' });
	}

	/** A key went down on the trigger: a virtual press it held is over. */
	public keyDown(): void {
		this._program.send({ type: 'key-down' });
	}

	/** Reports a click; `consumed` when it trails a virtual press the trigger already handled. */
	public clicked(): BrnTriggerCellClick {
		const outcome = this._program.send({ type: 'clicked' });
		return outcome.kind === 'stepped' ? outcome.result : 'free';
	}

	private _run(command: BrnTriggerCellCommand<Owner<Payload>, BrnHandleRegistration>): void {
		switch (command.type) {
			case 'link': {
				const link = command.owner.registerTrigger(command.id, this._entry);
				this._program.send({ type: 'linked', id: command.id, link });
				return;
			}
			case 'relink': {
				this._program.send({ type: 'linked', id: command.id, link: command.link.rename(command.id, command.by) });
				return;
			}
			case 'notify-payload': {
				command.link.payloadChanged();
				return;
			}
			case 'unlink': {
				command.link.unregister();
				return;
			}
		}
	}
}
