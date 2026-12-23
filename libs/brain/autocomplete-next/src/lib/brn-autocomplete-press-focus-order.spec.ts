import {
	ChangeDetectionStrategy,
	Component,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete>
			<button brnAutocompleteTrigger data-testid="first-trigger">first</button>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="first-popup">
				<input brnAutocompleteInput data-testid="first-input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
			</div>
		</div>
		<div style="margin-top: 200px">
			<div brnAutocomplete>
				<button brnAutocompleteTrigger data-testid="second-trigger">second</button>
				<div brnAutocompletePopup *brnAutocompletePortal data-testid="second-popup">
					<input brnAutocompleteInput data-testid="second-input" />
					<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
				</div>
			</div>
		</div>
	`,
})
class BesideHost {}

@Component({
	imports: [BrnAutocompleteImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="outer-trigger">Popover</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer-popup">
				<div brnAutocomplete>
					<button brnAutocompleteTrigger data-testid="first-trigger">first</button>
					<div brnAutocompletePopup *brnAutocompletePortal data-testid="first-popup">
						<input brnAutocompleteInput data-testid="first-input" />
						<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
					</div>
				</div>
			</div>
		</div>
		<p data-testid="text" style="margin-top: 300px">Plain text</p>
	`,
})
class NestedHost {}

function shown(id: string): boolean {
	return find(id)?.hasAttribute('data-open') ?? false;
}

describe.each([
	{ app: 'a zone.js app', provider: () => provideZoneChangeDetection() },
	{ app: 'a zoneless app', provider: () => provideZonelessChangeDetection() },
])('focus after a press that closes an autocomplete and does more, in $app', ({ provider }) => {
	let fixture: ComponentFixture<unknown>;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provider()] });
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(id: string): Promise<void> {
		await userEvent.click(get(`${id}-trigger`));
		await until(fixture, () => {
			expect(shown(`${id}-popup`)).toBe(true);
		});
		await settle(fixture);
	}

	it('goes into the popup that the press on another trigger opened', async () => {
		fixture = TestBed.createComponent<unknown>(BesideHost);
		fixture.autoDetectChanges();
		await open('first');
		expect(document.activeElement).toBe(get('first-input'));
		await open('second');
		expect(document.activeElement).toBe(get('second-input'));
		expect(shown('first-popup')).toBe(false);
	});

	it('goes to the trigger of the popover around it, which the same press closes', async () => {
		fixture = TestBed.createComponent<unknown>(NestedHost);
		fixture.autoDetectChanges();
		await open('outer');
		await open('first');
		await userEvent.click(get('text'));
		await until(fixture, () => {
			expect(shown('outer-popup')).toBe(false);
		});
		await settle(fixture);
		expect(find('first-popup')).toBeNull();
		expect(document.activeElement).toBe(get('outer-trigger'));
	});
});
