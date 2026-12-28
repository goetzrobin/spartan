import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { pressEscape } from './brn-combobox-press-testing.test';
import { find, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChangeDetails)="changed($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
class DismissHost {
	public readonly open = signal(true);
	public readonly answers = signal<'follow' | 'cancel' | 'ignore'>('follow');
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.answers() === 'cancel') details.cancel();
		if (this.answers() === 'follow') this.open.set(details.open);
	}
}

function shown(): boolean {
	return find('popup')?.hasAttribute('data-open') ?? false;
}

describe('ComboboxRoot.test.tsx › popupDismissConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<DismissHost>;
	let host: DismissHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DismissHost);
		host = fixture.componentInstance;
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{
			name: 'preserves a reopened popup when the composition ends right before the Escape',
			endWhileClosed: false,
			closes: false,
		},
		{
			name: 'dismisses a reopened popup when the composition ended while it was closed',
			endWhileClosed: true,
			closes: true,
		},
	])('$name [cbx-869]', async ({ endWhileClosed, closes }) => {
		host.answers.set('ignore');
		const end = (): boolean => document.body.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
		document.body.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		host.open.set(false);
		await until(fixture, () => {
			expect(shown()).toBe(false);
		});
		if (endWhileClosed) end();
		host.open.set(true);
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		if (!endWhileClosed) end();
		pressEscape();
		expect(host.changes).toHaveLength(closes ? 1 : 0);
	});
});
