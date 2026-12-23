import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, listbox, settle, until, wait } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [openOnInputClick]="opens()" [disabled]="disabled()" [readOnly]="readOnly()">
			<div brnAutocompleteInputGroup data-testid="group" style="padding: 20px">
				<span data-testid="icon">icon</span>
				<input brnAutocompleteInput data-testid="input" />
				<button type="button" data-testid="own">own button</button>
			</div>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class GroupHost {
	public readonly opens = signal(false);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
}

const AFTER_ANY_OPEN_MS = 100;

describe('a press on the input group, handleInputPress.ts', () => {
	let fixture: ComponentFixture<GroupHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create(setup: (host: GroupHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(GroupHost);
		setup(fixture.componentInstance);
		await settle(fixture);
	}

	async function pressed(id: string, options = {}): Promise<void> {
		await userEvent.click(get(id), options);
		await wait(AFTER_ANY_OPEN_MS);
		await settle(fixture);
	}

	it.each(['icon', 'group'])('focuses the input when the %s is pressed, and does not open the popup', async (id) => {
		await create();
		await pressed(id, id === 'group' ? { position: { x: 4, y: 4 } } : {});
		expect(document.activeElement).toBe(get('input'));
		expect(listbox()).toBeNull();
	});

	it('keeps the focus in the input while the popup is open, so typing goes on', async () => {
		await create();
		await userEvent.type(get('input'), 'o');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await pressed('icon');
		expect(document.activeElement).toBe(get('input'));
		await userEvent.keyboard('n');
		expect(get('input')).toHaveProperty('value', 'on');
		expect(listbox()).not.toBeNull();
	});

	it('opens the popup with openOnInputClick, as a press on the input does', async () => {
		await create((host) => {
			host.opens.set(true);
		});
		await pressed('icon');
		expect(document.activeElement).toBe(get('input'));
		expect(listbox()).not.toBeNull();
	});

	it('leaves a button of the app in the group alone', async () => {
		await create((host) => {
			host.opens.set(true);
		});
		await pressed('own');
		expect(document.activeElement).toBe(get('own'));
		expect(listbox()).toBeNull();
	});

	it('does nothing when the autocomplete is disabled', async () => {
		await create((host) => {
			host.opens.set(true);
			host.disabled.set(true);
		});
		await pressed('icon');
		expect(document.activeElement).not.toBe(get('input'));
		expect(listbox()).toBeNull();
	});
});
