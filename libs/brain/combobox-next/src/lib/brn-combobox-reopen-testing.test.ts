import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnComboboxInputValueChangeDetails, BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

export const REOPEN_CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-reopen-test[data-ending-style] { animation: combobox-close-test 10s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items()"
			[multiple]="multiple()"
			[defaultValue]="initial()"
			[defaultInputValue]="text()"
			[defaultOpen]="startsOpen()"
			(inputValueChangeDetails)="inputChanges.push($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" class="combobox-reopen-test">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxEmpty data-testid="empty">No matches</div>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
export class OwnStateHost {
	public readonly items = signal<readonly string[]>(['apple', 'apricot', 'banana']);
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly text = signal<string | undefined>(undefined);
	public readonly startsOpen = signal(false);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="open" (click)="open.set(true)">Open</button>
		<button type="button" data-testid="preset" (click)="preset()">preset</button>
		<div
			brnCombobox
			[items]="items"
			[multiple]="multiple()"
			[open]="open()"
			[inputValue]="inputValue()"
			[defaultValue]="initial()"
			(openChange)="openChanged($event)"
			(openChangeDetails)="openAsked($event)"
			(valueChange)="valueChanged($event)"
			(inputValueChangeDetails)="inputChanged($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" class="combobox-reopen-test">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
export class ParentStateHost {
	public readonly items = ['apple', 'apricot', 'banana'];
	public readonly multiple = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly inputValue = signal('');
	public readonly initial = signal<unknown>(null);
	public readonly refusesClears = signal(false);
	public readonly emptiesOnClose = signal(false);
	public readonly mirrorsValue = signal(false);
	public readonly ignoresOpens = signal(false);
	public readonly keepsText = signal(false);
	public readonly cancelsOpens = signal(false);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];

	public preset(): void {
		this.inputValue.set('banana');
		this.open.set(true);
	}

	public openAsked(details: BrnPopoverChangeDetails): void {
		if (details.open && this.cancelsOpens()) details.cancel();
	}

	public openChanged(open: boolean): void {
		if (open && this.ignoresOpens()) return;
		if (this.open() !== undefined) this.open.set(open);
		if (!open && this.emptiesOnClose()) this.inputValue.set('');
	}

	public valueChanged(value: unknown): void {
		if (this.mirrorsValue()) this.inputValue.set(typeof value === 'string' ? value : '');
	}

	public inputChanged(details: BrnComboboxInputValueChangeDetails): void {
		this.inputChanges.push(details);
		if (details.reason === 'input-clear' && this.refusesClears()) return;
		if (this.keepsText()) return;
		this.inputValue.set(details.value);
	}
}

export async function own(setup: (host: OwnStateHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(OwnStateHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export async function parent(setup: (host: ParentStateHost) => void) {
	const fixture = TestBed.createComponent(ParentStateHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

type Fixture = ComponentFixture<OwnStateHost> | ComponentFixture<ParentStateHost>;

export async function opened(fixture: Fixture, by = 'trigger'): Promise<void> {
	await userEvent.click(get(by));
	await until(fixture, () => {
		expect(document.activeElement).toBe(input());
	});
}

export async function closing(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
	});
}

export async function reopened(fixture: Fixture, by = 'trigger'): Promise<void> {
	await userEvent.click(get(by));
	await until(fixture, () => {
		expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
	});
	await settle(fixture);
}
