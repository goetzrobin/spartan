import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnField } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, hiddenInput, input, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnAutocomplete
			name="search"
			[readOnly]="readOnly()"
			[disabled]="disabled()"
			[defaultOpen]="defaultOpen()"
			[defaultValue]="defaultValue()"
			(valueChangeDetails)="changes.push($event)"
		>
			<button brnAutocompleteClear data-testid="clear">clear</button>
			<button brnAutocompleteTrigger data-testid="trigger"><brn-autocomplete-value /></button>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="alpha">alpha</div>
					<div brnAutocompleteItem value="beta">beta</div>
				</div>
			</div>
		</div>
	`,
})
class PopupInputHost {
	public readonly readOnly = signal(false);
	public readonly disabled = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly defaultValue = signal<string | undefined>(undefined);
	public readonly changes: BrnFormControlChangeDetails<string>[] = [];
}

@Component({
	imports: [BrnAutocompleteImports, BrnField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField name="addressLine1">
			<div brnAutocomplete (valueChangeDetails)="changes.push($event)">
				<input brnAutocompleteInput data-testid="input" autocomplete="address-line1" />
				<div brnAutocompletePopup *brnAutocompletePortal>
					<div brnAutocompleteList>
						<div brnAutocompleteItem value="1 Main St">1 Main St</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class VisibleInputHost {
	public readonly changes: BrnFormControlChangeDetails<string>[] = [];
}

describe('BrnAutocomplete hidden input', () => {
	let fixture: ComponentFixture<unknown>;

	async function create<Host>(type: new () => Host, setup: (host: Host) => void = () => undefined): Promise<Host> {
		const created = TestBed.createComponent(type);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	function autofill(value: string): void {
		const hidden = hiddenInput();
		hidden.value = value;
		hidden.dispatchEvent(new Event('input', { bubbles: true }));
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('applies hidden-input autofill to the popup input value [ac-21] [ac-109]', async () => {
		const host = await create(PopupInputHost);
		expect(hiddenInput().type).toBe('text');
		expect(hiddenInput().getAttribute('name')).toBe('search');

		autofill('beta');
		await settle(fixture);

		expect(host.changes.map(({ value, reason }) => ({ value, reason }))).toEqual([{ value: 'beta', reason: 'none' }]);
		expect(get('trigger').getAttribute('role')).toBe('combobox');
		expect(get('trigger').textContent.trim()).toBe('beta');
	});

	it('ignores hidden-input autofill when the visible input owns the form value [ac-110]', async () => {
		const host = await create(VisibleInputHost);
		expect(input().getAttribute('name')).toBe('addressLine1');

		await userEvent.fill(input(), '1 Test St');
		await settle(fixture);
		expect(input().value).toBe('1 Test St');

		expect(hiddenInput().hasAttribute('name')).toBe(false);
		autofill('Apt 4B');
		await settle(fixture);

		expect(input().value).toBe('1 Test St');
		expect(host.changes.map(({ value, reason }) => ({ value, reason }))).toEqual([
			{ value: '1 Test St', reason: 'input-change' },
		]);
	});

	it.each(['readOnly', 'disabled'] as const)(
		'ignores hidden-input autofill when %s [ac-22] [ac-27] [ac-111]',
		async (name) => {
			const host = await create(PopupInputHost, (component) => {
				component[name].set(true);
			});
			expect(hiddenInput().getAttribute('name')).toBe('search');

			autofill('beta');
			await settle(fixture);

			expect(host.changes).toEqual([]);
			expect(get('trigger').textContent.trim()).toBe('');
		},
	);

	it('moves focus from the hidden input to the trigger, not to the clear button before it, while the input sits in the popup', async () => {
		await create(PopupInputHost, (component) => {
			component.defaultValue.set('al');
			component.defaultOpen.set(true);
		});
		expect(find('input')).not.toBeNull();
		expect(get('clear').hidden).toBe(false);

		hiddenInput().focus();

		expect(document.activeElement).toBe(get('trigger'));
	});

	it('moves focus from the hidden input to the visible input beside the trigger', async () => {
		await create(VisibleInputHost);

		hiddenInput().focus();

		expect(document.activeElement).toBe(input());
	});
});
