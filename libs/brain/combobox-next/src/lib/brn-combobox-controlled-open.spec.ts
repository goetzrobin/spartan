import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until, visibleOptions, wait } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-deferred-test[data-ending-style] { animation: combobox-close-test 10s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items"
			[open]="open()"
			[openOnInputClick]="openOnInputClick()"
			(openChange)="changed($event)"
			(openChangeDetails)="details.push($event.reason)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal class="combobox-deferred-test" data-testid="popup">
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OutsideHost {
	public readonly items = ['Apple', 'Apricot', 'Banana'];
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly openOnInputClick = signal(true);
	public readonly closeAfter = signal<number | null>(null);
	public readonly changes: boolean[] = [];
	public readonly details: string[] = [];

	public changed(open: boolean): void {
		this.changes.push(open);
		const delay = this.closeAfter();
		if (open || delay === null) return;
		void wait(delay).then(() => {
			this.open.set(false);
		});
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [open]="true" (openChange)="changes.push($event)">
			<button brnComboboxTrigger>Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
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
class InsideHost {
	public readonly items = ['Apple', 'Apricot', 'Banana', 'Grape', 'Orange'];
	public readonly changes: boolean[] = [];
}

function optionTexts(): readonly string[] {
	return visibleOptions().map((option) => option.textContent.trim());
}

describe('ComboboxRoot.test.tsx open state on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function outside(setup: (host: OutsideHost) => void = () => undefined): Promise<OutsideHost> {
		const created = TestBed.createComponent(OutsideHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	async function listOpen(open: boolean): Promise<void> {
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')?.checkVisibility() ?? false).toBe(open);
		});
	}

	it('keeps the popup open on a second input click by default [cbx-499]', async () => {
		const host = await outside();
		await userEvent.click(input());
		await listOpen(true);
		await userEvent.click(input());
		await settle(fixture);
		await listOpen(true);
		expect(host.changes).toEqual([true]);
	});

	it('does not open on input click when false, but opens on typing [cbx-500]', async () => {
		await outside((host) => {
			host.openOnInputClick.set(false);
		});
		await userEvent.click(input());
		await settle(fixture);
		expect(document.querySelector('[role="listbox"]')?.checkVisibility() ?? false).toBe(false);
		await userEvent.type(input(), 'a');
		await listOpen(true);
	});

	it('ignores a request to open an open popup before anything is notified [cbx-555]', async () => {
		const host = await outside();
		input().focus();
		await userEvent.keyboard('a');
		await listOpen(true);
		expect(host.changes).toEqual([true]);
		expect(host.details).toHaveLength(1);
		await userEvent.keyboard('p');
		await userEvent.click(input());
		await settle(fixture);
		expect(host.changes).toEqual([true]);
		expect(host.details).toHaveLength(1);
	});

	it('releases filtering when a controlled popup ignores a close request [cbx-551]', async () => {
		const created = TestBed.createComponent(InsideHost);
		fixture = created;
		await settle(created);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(optionTexts()).not.toContain('Banana');
		});
		await userEvent.click(get('Apple'));
		await settle(fixture);
		expect(created.componentInstance.changes.at(-1)).toBe(false);
		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(get('popup').checkVisibility()).toBe(true);
		await userEvent.clear(input());
		await userEvent.type(input(), 'ba');
		expect(input().value).toBe('ba');
		await until(fixture, () => {
			expect(optionTexts()).toContain('Banana');
			expect(optionTexts()).not.toContain('Apple');
		});
	});

	it('keeps filtered content stable when a controlled close is deferred [cbx-552]', async () => {
		const style = document.createElement('style');
		style.textContent = CLOSE_STYLE;
		document.head.append(style);
		await outside((host) => {
			host.open.set(true);
			host.closeAfter.set(50);
		});
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.click(get('Apple'));
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
		expect(input().value).toBe('Apple');
		expect(optionTexts()).toContain('Apple');
		expect(optionTexts()).toContain('Apricot');
		style.remove();
	});
});
