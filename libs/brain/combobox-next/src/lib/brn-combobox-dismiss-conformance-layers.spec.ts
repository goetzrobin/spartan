import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { clickMouse, pressEscape } from './brn-combobox-press-testing.test';
import { find, get, settle, until } from './brn-combobox-testing.test';

type Layer = 'first' | 'second';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="first()" (openChangeDetails)="changed('first', $event)">
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal data-testid="first">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div brnCombobox [open]="second()" (openChangeDetails)="changed('second', $event)">
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal data-testid="second">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
	`,
})
class LayersHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: [Layer, boolean, string][] = [];

	protected changed(id: Layer, details: BrnPopoverChangeDetails): void {
		this.changes.push([id, details.open, details.reason]);
		this[id].set(details.open);
	}
}

describe.each([
	{ order: 'declaration order', earlier: 'first', later: 'second' },
	{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
] as const)('popupDismissConformanceTests with two comboboxes opened in $order', ({ earlier, later }) => {
	let fixture: ComponentFixture<LayersHost>;
	let host: LayersHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(LayersHost);
		host = fixture.componentInstance;
		for (const id of [earlier, later]) {
			host[id].set(true);
			await until(fixture, () => {
				expect(find(id)?.hasAttribute('data-open')).toBe(true);
			});
		}
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes only the later of the two on Escape, and the earlier on the next [cbx-867]', async () => {
		pressEscape();
		expect(host.changes).toEqual([[later, false, 'escape-key']]);
		await settle(fixture);
		pressEscape();
		expect(host.changes).toEqual([
			[later, false, 'escape-key'],
			[earlier, false, 'escape-key'],
		]);
	});

	it.each([
		{ name: 'keeps both open', pressed: 'later', closed: [] },
		{ name: 'closes the later', pressed: 'earlier', closed: [later] },
	] as const)('$name on a press inside the $pressed of the two [cbx-878]', async ({ pressed, closed }) => {
		clickMouse(get(pressed === 'later' ? later : earlier));
		await settle(fixture);
		expect(host.changes.map(([id]) => id)).toEqual(closed);
	});
});
