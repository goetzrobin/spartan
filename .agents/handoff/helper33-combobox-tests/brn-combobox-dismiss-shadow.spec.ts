import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails, BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { clickMouse, reasons } from './brn-combobox-press-testing.test';
import { settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (openChangeDetails)="changes.push($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal="let ctx; container: container()" data-testid="popup">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ShadowHost {
	public readonly container = input.required<BrnPopoverContainer>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('popupDismissConformanceTests of a combobox in a shadow root', () => {
	let shadowHost: HTMLElement;
	let shadowRoot: ShadowRoot;
	let fixture: ComponentFixture<ShadowHost>;

	beforeEach(() => {
		shadowHost = document.body.appendChild(document.createElement('div'));
		shadowRoot = shadowHost.attachShadow({ mode: 'open' });
		fixture = TestBed.createComponent(ShadowHost, { bindings: [inputBinding('container', () => shadowRoot)] });
		shadowRoot.appendChild(fixture.nativeElement);
	});

	afterEach(() => {
		fixture.destroy();
		shadowHost.remove();
	});

	function inShadow(id: string): HTMLElement {
		const element = shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);
		if (element === null) throw new Error(`no element with data-testid="${id}" in the shadow root`);
		return element;
	}

	it.each([
		{ name: 'another element in the same shadow root', target: () => inShadow('outside') },
		{ name: 'the page outside the shadow root', target: () => document.body },
	])('closes on a press on $name when rendered in a shadow root [cbx-874]', async ({ target }) => {
		await settle(fixture);
		clickMouse(inShadow('trigger'));
		await until(fixture, () => {
			expect(inShadow('popup').hasAttribute('data-open')).toBe(true);
		});
		await settle(fixture);
		const { changes } = fixture.componentInstance;
		changes.splice(0);
		clickMouse(target());
		expect(reasons(changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		expect(changes[0]?.triggerId).toBe(inShadow('trigger').id);
	});
});
