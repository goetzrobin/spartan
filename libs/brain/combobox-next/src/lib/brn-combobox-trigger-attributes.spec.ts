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
		<div
			brnCombobox
			side="right"
			[multiple]="multiple()"
			[defaultValue]="value()"
			[required]="required()"
			[readOnly]="readOnly()"
		>
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput />
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class InputInsideHost {
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(null);
	public readonly required = signal(false);
	public readonly readOnly = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [required]="required()" [readOnly]="readOnly()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class InputOutsideHost {
	public readonly items = ['apple', 'banana'];
	public readonly required = signal(false);
	public readonly readOnly = signal(false);
}

describe('ComboboxTrigger.test.tsx attributes on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function inside(setup: (host: InputInsideHost) => void = () => undefined): Promise<HTMLElement> {
		const created = TestBed.createComponent(InputInsideHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return get('trigger');
	}

	async function outside(setup: (host: InputOutsideHost) => void = () => undefined): Promise<HTMLElement> {
		const created = TestBed.createComponent(InputOutsideHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return get('trigger');
	}

	async function expanded(trigger: HTMLElement, open: boolean): Promise<void> {
		await until(fixture, () => {
			expect(trigger.getAttribute('aria-expanded')).toBe(String(open));
			expect(document.querySelector('[role="listbox"]')?.checkVisibility() ?? false).toBe(open);
		});
	}

	describe('aria attributes', () => {
		it('sets aria-required attribute when required (input inside popup) [cbx-699]', async () => {
			const trigger = await inside((host) => {
				host.required.set(true);
			});
			expect(trigger.getAttribute('aria-required')).toBe('true');
		});

		it('does not set aria-required attribute when the input is outside the popup [cbx-700]', async () => {
			const trigger = await outside((host) => {
				host.required.set(true);
			});
			expect(trigger.hasAttribute('aria-required')).toBe(false);
		});

		it('sets aria-readonly attribute when readOnly (input inside popup) [cbx-701]', async () => {
			const trigger = await inside((host) => {
				host.readOnly.set(true);
			});
			expect(trigger.getAttribute('role')).toBe('combobox');
			expect(trigger.getAttribute('aria-readonly')).toBe('true');
		});

		it('does not set aria-readonly attribute when the input is outside the popup [cbx-702]', async () => {
			const trigger = await outside((host) => {
				host.readOnly.set(true);
			});
			expect(trigger.hasAttribute('role')).toBe(false);
			expect(trigger.hasAttribute('aria-readonly')).toBe(false);
			expect(input().getAttribute('aria-readonly')).toBe('true');
		});

		it('sets all aria attributes on the input when closed [cbx-703]', async () => {
			const trigger = await inside();
			expect(trigger.getAttribute('tabindex')).toBe('0');
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
			expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
			expect(trigger.hasAttribute('aria-controls')).toBe(false);
		});

		it('sets all aria attributes on the trigger when open [cbx-704]', async () => {
			const trigger = await inside();
			await userEvent.click(trigger);
			await expanded(trigger, true);
			const popup = get('popup');
			expect(popup.getAttribute('role')).toBe('dialog');
			expect(trigger.getAttribute('tabindex')).toBe('0');
			expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
			expect(popup.id).not.toBe('');
			expect(trigger.getAttribute('aria-controls')).toBe(popup.id);
		});
	});

	describe('data state attributes', () => {
		it('sets data-popup-side to the current popup side [cbx-710]', async () => {
			const trigger = await inside();
			expect(trigger.hasAttribute('data-popup-side')).toBe(false);
			await userEvent.click(trigger);
			await expanded(trigger, true);
			await until(fixture, () => {
				expect(trigger.getAttribute('data-popup-side')).toBe('right');
			});
			await userEvent.click(document.body, { position: { x: 5, y: 300 } });
			await expanded(trigger, false);
			expect(trigger.hasAttribute('data-popup-side')).toBe(false);
		});

		it('toggles data-list-empty when the filtered list is empty [cbx-711]', async () => {
			const trigger = await outside();
			await userEvent.click(trigger);
			await expanded(trigger, true);
			expect(trigger.hasAttribute('data-list-empty')).toBe(false);
			await userEvent.type(input(), 'zzz');
			await settle(fixture);
			expect(trigger.hasAttribute('data-list-empty')).toBe(true);
			await userEvent.clear(input());
			await settle(fixture);
			expect(trigger.hasAttribute('data-list-empty')).toBe(false);
		});

		it('does not mark a list that was never opened as empty when it has items', async () => {
			const trigger = await outside();
			expect(trigger.hasAttribute('data-list-empty')).toBe(false);
			expect(input().hasAttribute('data-list-empty')).toBe(false);
		});

		it('does not mark a list whose items are not known before the first open as empty', async () => {
			const trigger = await inside();
			expect(trigger.hasAttribute('data-list-empty')).toBe(false);
		});

		it('has data-placeholder when no value is selected [cbx-712]', async () => {
			const trigger = await inside();
			expect(trigger.hasAttribute('data-placeholder')).toBe(true);
		});

		it('does not have data-placeholder when value is selected [cbx-713]', async () => {
			const trigger = await inside((host) => {
				host.value.set('a');
			});
			expect(trigger.hasAttribute('data-placeholder')).toBe(false);
		});

		it('has data-placeholder when multiple mode has empty array [cbx-714]', async () => {
			const trigger = await inside((host) => {
				host.multiple.set(true);
				host.value.set([]);
			});
			expect(trigger.hasAttribute('data-placeholder')).toBe(true);
		});

		it('does not have data-placeholder when multiple mode has a default value [cbx-715]', async () => {
			const trigger = await inside((host) => {
				host.multiple.set(true);
				host.value.set(['a']);
			});
			expect(trigger.hasAttribute('data-placeholder')).toBe(false);
		});
	});
});
