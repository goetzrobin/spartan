import {
	ChangeDetectionStrategy,
	Component,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { reasons } from './brn-autocomplete-press-testing.test';
import { find, get, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete (openChangeDetails)="changes.push($event)">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
			</div>
		</div>
		<p data-testid="text" style="margin-top: 300px">Plain text</p>
		<button data-testid="other">Other</button>
	`,
})
class PopupInputHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe.each([
	{ app: 'a zone.js app', provider: () => provideZoneChangeDetection() },
	{ app: 'a zoneless app', provider: () => provideZonelessChangeDetection() },
])('an autocomplete with its input in the popup, closed by an outside press in $app', ({ provider }) => {
	let fixture: ComponentFixture<PopupInputHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provider()] });
		fixture = TestBed.createComponent(PopupInputHost);
		fixture.autoDetectChanges();
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(find('input'));
		});
		fixture.componentInstance.changes.splice(0);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ button: 'left', target: 'text', focused: 'trigger' },
		{ button: 'right', target: 'text', focused: 'trigger' },
		{ button: 'left', target: 'other', focused: 'other' },
	] as const)(
		'closes on a $button press on $target and leaves focus on $focused',
		async ({ button, target, focused }) => {
			await userEvent.click(get(target), { button });
			expect(reasons(fixture.componentInstance.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			await until(fixture, () => {
				expect(find('popup')?.hasAttribute('data-open') ?? false).toBe(false);
			});
			expect(document.activeElement).toBe(get(focused));
		},
	);
});
