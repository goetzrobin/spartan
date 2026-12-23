import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [openOnInputClick]="true" (openChangeDetails)="changes.push($event)">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="app" style="margin-top: 200px"></div>
	`,
})
class AddedElementHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('a press on an element added to the page while an autocomplete is open', () => {
	let fixture: ComponentFixture<AddedElementHost>;
	let host: AddedElementHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(AddedElementHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('input'));
		await until(fixture, () => {
			expect(find('popup')?.hasAttribute('data-open')).toBe(true);
		});
		await settle(fixture);
		host.changes.splice(0);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ title: 'stays open for a new child of the body', tag: 'div', into: 'body', reported: [] },
		{ title: 'closes for one that takes focus', tag: 'button', into: 'body', reported: ['focus-out'] },
		{ title: 'closes for one added inside the app', tag: 'div', into: 'app', reported: ['outside-press'] },
	] as const)('$title', async ({ tag, into, reported }) => {
		const added = document.createElement(tag);
		added.textContent = 'added';
		(into === 'body' ? document.body : get('app')).append(added);
		try {
			await userEvent.click(added);
			await settle(fixture);
			expect(host.changes.map(({ open, reason }) => ({ open, reason }))).toEqual(
				reported.map((reason) => ({ open: false, reason })),
			);
		} finally {
			added.remove();
		}
	});

	it('stays open when its input has lost focus before a button in the new child takes it', async () => {
		const added = document.createElement('div');
		const text = added.appendChild(document.createElement('p'));
		const button = added.appendChild(document.createElement('button'));
		text.textContent = 'text';
		button.textContent = 'button';
		document.body.append(added);
		try {
			await userEvent.click(text);
			await settle(fixture);
			expect(document.activeElement).toBe(document.body);
			await userEvent.click(button);
			await settle(fixture);
			expect(document.activeElement).toBe(button);
			expect(host.changes).toEqual([]);
		} finally {
			added.remove();
		}
	});
});
