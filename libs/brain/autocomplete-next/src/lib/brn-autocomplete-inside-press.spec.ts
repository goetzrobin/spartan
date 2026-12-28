import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, listbox, settle, until, wait } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="outside">outside</p>
		<div brnAutocomplete>
			<div brnAutocompleteInputGroup data-testid="group" style="padding: 20px">
				<span role="group" data-testid="addon"><span data-testid="icon">icon</span></span>
				<input brnAutocompleteInput data-testid="input" />
			</div>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class GroupHost {}

const AFTER_ANY_CLOSE_MS = 200;

describe('a press inside the input group while the popup is open, AriaCombobox.tsx:1419', () => {
	let fixture: ComponentFixture<GroupHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(GroupHost);
		await settle(fixture);
		await userEvent.type(get('input'), 'o');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each(['icon', 'addon'])('on the %s of an addon leaves the popup open', async (id) => {
		await userEvent.click(get(id));
		await wait(AFTER_ANY_CLOSE_MS);
		await settle(fixture);
		expect(listbox()).not.toBeNull();
	});

	it('on the padding of the group leaves the popup open', async () => {
		await userEvent.click(get('group'), { position: { x: 4, y: 4 } });
		await wait(AFTER_ANY_CLOSE_MS);
		await settle(fixture);
		expect(listbox()).not.toBeNull();
	});

	it('outside the group still closes it', async () => {
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	});
});
