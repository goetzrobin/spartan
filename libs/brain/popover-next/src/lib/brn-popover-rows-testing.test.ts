import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverTriggerCell } from './brn-popover-trigger-cell';
import { brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import { type BrnTriggerId, toBrnTriggerId } from './model/brn-popover-model';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[handle]="handle"
			[triggerId]="wanted()"
			[triggerRenamed]="mode()"
			[suspended]="suspended()"
			[open]="open()"
			(openChangeDetails)="changed($event.open)"
		>
			<div brnPopoverPopup *brnPopoverPortal>Popup</div>
		</div>
	`,
})
export class HandleHost {
	public readonly handle = createBrnPopoverHandle();
	public readonly wanted = signal<string | undefined>(undefined);
	public readonly mode = signal<'follow' | 'close'>('follow');
	public readonly suspended = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly onChange = signal<(open: boolean) => void>(() => undefined);

	protected changed(open: boolean): void {
		this.onChange()(open);
	}
}

/** Buttons that a list reuses for its rows, under an owner that puts its own name before the row. */
export class Rows {
	private readonly _names: { owner: string; idOf: ((row: string) => string) | null } = { owner: 'x', idOf: null };
	public readonly host = TestBed.createComponent(HandleHost).componentInstance;
	public readonly handle = this.host.handle;
	public readonly buttons: readonly {
		readonly element: HTMLElement;
		id(): BrnTriggerId | null;
		show(row: string): void;
		take(own: string): void;
		name(own: string): void;
		remove(): void;
	}[];

	constructor(
		rows: readonly string[],
		private readonly _tag: 'button' | 'span' = 'button',
	) {
		this.buttons = rows.map((first) => this._button(first));
	}

	/** The owner names its buttons by `idOf`, a button of its own keeps what `own` gave it. */
	public call(newId: (id: string) => string, idOf: (row: string) => string): void {
		this._names.idOf = idOf;
		this.handle.ownerRenamed((id) => toBrnTriggerId(newId(id)));
	}

	/** Gives the owner another name without telling the handle. */
	public name(owner: string): void {
		this._names.owner = owner;
	}

	public ownerRenamed(owner: string): void {
		const before = this._names.owner;
		this._names.owner = owner;
		this.handle.ownerRenamed((id) => toBrnTriggerId(id.replace(new RegExp(`^${before}-`), `${owner}-`)));
	}

	private _button(first: string) {
		const shown: { row: string; own: string | null } = { row: first, own: null };
		const element = document.createElement(this._tag);
		const id = () => toBrnTriggerId(shown.own ?? this._names.idOf?.(shown.row) ?? `${this._names.owner}-${shown.row}`);
		const cell = new BrnPopoverTriggerCell({
			element,
			disabled: () => false,
			payload: () => `row ${shown.row}`,
			closeDelay: () => 0,
			press: () => 'toggles',
			ownerRenamed: () => cell.rename(id(), 'owner'),
		});
		cell.register(this.handle, id());
		return {
			element,
			id: () => cell.id(),
			show: (row: string) => {
				shown.row = row;
				cell.rename(id(), 'trigger');
			},
			/** Takes an id of its own, as a trigger with an `id` does. */
			take: (own: string) => {
				shown.own = own;
				cell.rename(id(), 'trigger');
			},
			/** Has another id when the owner asks for it. */
			name: (own: string) => {
				shown.own = own;
			},
			remove: () => cell.unregister(),
		};
	}
}

export async function opened(rows: readonly string[], row: string, tag?: 'button' | 'span'): Promise<Rows> {
	const list = new Rows(rows, tag);
	await TestBed.tick();
	list.handle.open(`x-${row}`);
	expect(list.handle.triggerId()).toBe(`x-${row}`);
	return list;
}

export function holder(list: Rows, id: string): HTMLElement | undefined {
	return list.handle.triggers().get(toBrnTriggerId(id))?.element;
}

export function anchor(list: Rows): string | null {
	const target = list.handle.target();
	return target === null ? null : brnPopoverAnchorTrigger(target.api.state());
}

export const settled = () => new Promise<void>((resolve) => setTimeout(resolve));
