import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { AutocompleteHost, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnAutocomplete name="q" submitOnItemClick defaultValue="alpha">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompletePopup *brnAutocompletePortal>
					<div brnAutocompleteList>
						<div brnAutocompleteItem value="alpha">alpha</div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class SubmittingHost {
	public readonly submissions: (FormDataEntryValue | null)[] = [];

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target).get('q'));
	}
}

describe('BrnAutocomplete value equal to the current one', () => {
	let fixture: ComponentFixture<AutocompleteHost> | ComponentFixture<SubmittingHost>;

	async function opened(setup: (host: AutocompleteHost) => void): Promise<AutocompleteHost> {
		const created = TestBed.createComponent(AutocompleteHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		return created.componentInstance;
	}

	function reported(host: AutocompleteHost): readonly { value: string; reason: string }[] {
		return host.details.map(({ value, reason }) => ({ value, reason }));
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ mode: 'uncontrolled', controlled: false },
		{ mode: 'controlled', controlled: true },
	])('announces a pressed item that is already the $mode value once, and closes', async ({ controlled }) => {
		const host = await opened((component) => {
			component.controlled.set(controlled);
			if (controlled) component.value.set('alpha');
			else component.defaultValue.set('alpha');
		});
		await userEvent.click(option('alpha'));
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});

		expect(host.values).toEqual(['alpha']);
		expect(reported(host)).toEqual([{ value: 'alpha', reason: 'item-press' }]);
		expect(input().value).toBe('alpha');
	});

	it('announces an item equal to the value once when Enter picks it', async () => {
		const host = await opened((component) => {
			component.defaultValue.set('alpha');
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});

		expect(reported(host)).toEqual([{ value: 'alpha', reason: 'item-press' }]);
	});

	it('stays silent when the typed text leaves the value as it is', async () => {
		const host = await opened((component) => {
			component.defaultValue.set('a');
		});
		input().select();
		await userEvent.keyboard('a');
		await settle(fixture);

		expect(host.values).toEqual([]);
		expect(input().value).toBe('a');
	});

	it('submits once when the pressed item is already the value', async () => {
		const created = TestBed.createComponent(SubmittingHost);
		fixture = created;
		await settle(created);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await settle(created);
		await userEvent.click(option('alpha'));
		await settle(created);

		expect(created.componentInstance.submissions).toEqual(['alpha']);
	});
});
