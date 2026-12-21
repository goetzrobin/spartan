import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnField, BrnForm } from '@spartan-ng/brain/field-next';
import { BrnInput } from '@spartan-ng/brain/input-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, hiddenInput, input, option, settle, until } from './brn-autocomplete-testing.test';

function searchOf(event: SubmitEvent): FormDataEntryValue | null {
	event.preventDefault();
	return event.target instanceof HTMLFormElement ? new FormData(event.target).get('search') : null;
}

@Component({
	imports: [BrnAutocompleteImports, BrnField, BrnForm, BrnInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (submit)="submissions.push(search($event))">
			<div brnField name="search">
				<div
					brnAutocomplete
					[defaultValue]="defaultValue()"
					[readOnly]="readOnly()"
					[submitOnItemClick]="submitOnItemClick()"
					[form]="form()"
				>
					<button brnAutocompleteTrigger data-testid="trigger"><brn-autocomplete-value /></button>
					<div brnAutocompletePopup *brnAutocompletePortal>
						<input brnInput brnAutocompleteInput data-testid="input" />
						<div brnAutocompleteList>
							@for (item of items; track item) {
								<div brnAutocompleteItem [value]="item">{{ item }}</div>
							}
						</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
		<form id="external-form" (submit)="external.push(search($event))"></form>
	`,
})
class PopupInputFormHost {
	public readonly readOnly = signal(false);
	public readonly submitOnItemClick = signal(false);
	public readonly form = signal<string | undefined>(undefined);
	public readonly external: (FormDataEntryValue | null)[] = [];
	public readonly defaultValue = signal<string | undefined>(undefined);
	public readonly items = ['alpha', 'alpine'];
	public readonly submissions: (FormDataEntryValue | null)[] = [];
	public readonly search = searchOf;
}

@Component({
	imports: [BrnAutocompleteImports, BrnField, BrnForm],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (submit)="submissions.push(search($event))">
			<div brnField name="search">
				<div brnAutocomplete inline>
					<input brnAutocompleteInput data-testid="input" />
					<div brnAutocompleteList>
						@for (item of items; track item) {
							<div brnAutocompleteItem [value]="item">{{ item }}</div>
						}
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class InlineFormHost {
	public readonly items = ['alpha', 'alpine'];
	public readonly submissions: (FormDataEntryValue | null)[] = [];
	public readonly search = searchOf;
}

describe('BrnAutocomplete hidden input in a form', () => {
	let fixture: ComponentFixture<unknown>;

	async function create<Host>(type: new () => Host, setup: (host: Host) => void = () => undefined): Promise<Host> {
		const created = TestBed.createComponent(type);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('submits the popup input value through native FormData when rendering a field-aware input [ac-74]', async () => {
		const host = await create(PopupInputFormHost);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().hasAttribute('name')).toBe(false);

		await userEvent.click(option('alpha'));
		await until(fixture, () => {
			expect(get('trigger').textContent.trim()).toBe('alpha');
		});
		await userEvent.click(get('submit'));

		expect(host.submissions).toEqual(['alpha']);
	});

	it('submits the inline input value through native FormData [ac-75]', async () => {
		const host = await create(InlineFormHost);
		expect(input().getAttribute('name')).toBe('search');
		expect(hiddenInput().type).toBe('text');
		expect(hiddenInput().hasAttribute('name')).toBe(false);

		await userEvent.type(input(), 'alp');
		await userEvent.click(get('submit'));

		expect(host.submissions).toEqual(['alp']);
	});

	it('submits a default popup input value through native FormData before the popup opens [ac-78]', async () => {
		const host = await create(PopupInputFormHost, (component) => {
			component.defaultValue.set('alpha');
		});

		await userEvent.click(get('submit'));

		expect(host.submissions).toEqual(['alpha']);
	});

	it.each([
		{ from: 'an empty value', value: undefined },
		{ from: 'another value', value: 'alpine' },
		{ from: 'the same value', value: 'alpha' },
	])('submits the picked value once when the input sits in the popup, from $from', async ({ value }) => {
		const host = await create(PopupInputFormHost, (component) => {
			component.submitOnItemClick.set(true);
			component.defaultValue.set(value);
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await userEvent.fill(input(), 'al');
		await userEvent.click(option('alpha'));
		await settle(fixture);

		expect(host.submissions).toEqual(['alpha']);
	});

	it('submits the picked value to the external form named by `form` when the input sits in the popup', async () => {
		const host = await create(PopupInputFormHost, (component) => {
			component.submitOnItemClick.set(true);
			component.form.set('external-form');
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await userEvent.click(option('alpha'));
		await settle(fixture);

		expect(host.external).toEqual(['alpha']);
		expect(host.submissions).toEqual([]);
	});

	it('does not submit autofilled text the control refused', async () => {
		const host = await create(PopupInputFormHost, (component) => {
			component.defaultValue.set('alpha');
			component.readOnly.set(true);
		});
		hiddenInput().value = 'alpine';
		hiddenInput().dispatchEvent(new Event('input', { bubbles: true }));
		await settle(fixture);
		await userEvent.click(get('submit'));

		expect(host.submissions).toEqual(['alpha']);
	});
});
