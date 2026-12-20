import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultOpen]="defaultOpen()" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OutsideHost {
	public readonly defaultOpen = signal(true);
	public readonly items = signal<readonly string[]>(['a']);
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class InsideHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen [disabled]="disabled()" [readOnly]="readOnly()" (valueChange)="values.push($event)">
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class NoInputHost {
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly values: unknown[] = [];
}

function enter(target: HTMLElement, keyCode?: number): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, keyCode });
	target.dispatchEvent(event);
	return event;
}

describe('BrnComboboxList and BrnComboboxPopup', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function outside(setup: (host: OutsideHost) => void = () => undefined): Promise<OutsideHost> {
		const host = TestBed.createComponent(OutsideHost);
		fixture = host;
		setup(host.componentInstance);
		await settle(host);
		return host.componentInstance;
	}

	it('does not prevent Enter when no item is highlighted [cbx-245]', async () => {
		await outside();
		const event = enter(get('list'));
		await settle(fixture);
		expect(event.defaultPrevented).toBe(false);
	});

	it('selects the highlighted item with Enter [cbx-246]', async () => {
		const host = await outside();
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('a').hasAttribute('data-highlighted')).toBe(true);
		});
		enter(get('list'));
		await settle(fixture);
		expect(host.values).toEqual(['a']);
	});

	describe.for([{ disabled: true }, { readOnly: true }])(
		'ignores Enter when interaction is disabled: %o [cbx-247]',
		(props) => {
			it('does not change the value', async () => {
				const host = TestBed.createComponent(NoInputHost);
				fixture = host;
				host.componentInstance.disabled.set(props.disabled === true);
				host.componentInstance.readOnly.set(props.readOnly === true);
				await settle(host);
				enter(get('list'));
				await settle(host);
				expect(host.componentInstance.values).toEqual([]);
			});
		},
	);

	it('exposes open state via data attributes mapping [cbx-248]', async () => {
		await outside();
		expect(get('popup').hasAttribute('data-open')).toBe(true);
	});

	it('sets role to presentation when input renders outside the popup [cbx-249]', async () => {
		await outside();
		expect(get('popup').getAttribute('role')).toBe('presentation');
	});

	it('sets role to dialog when input renders inside the popup [cbx-250]', async () => {
		fixture = TestBed.createComponent(InsideHost);
		await until(fixture, () => {
			expect(get('popup').getAttribute('role')).toBe('dialog');
		});
	});

	it('does not select the highlighted item with an Enter that commits IME text [cbx-275]', async () => {
		const host = await outside((setup) => {
			setup.defaultOpen.set(false);
			setup.items.set(['a', 'b', 'c']);
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('a').hasAttribute('data-highlighted')).toBe(true);
		});
		enter(input(), 229);
		await settle(fixture);
		expect(host.values).toEqual([]);
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(get('a').hasAttribute('data-highlighted')).toBe(true);
	});

	it('does not move the highlight with arrow keys that pick an IME candidate [cbx-276]', async () => {
		await outside((setup) => {
			setup.defaultOpen.set(false);
			setup.items.set(['a', 'b', 'c']);
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('a').hasAttribute('data-highlighted')).toBe(true);
		});
		input().dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 229, bubbles: true, cancelable: true }),
		);
		await settle(fixture);
		expect(get('a').hasAttribute('data-highlighted')).toBe(true);
	});
});
