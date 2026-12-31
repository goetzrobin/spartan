import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { brnActiveFocus } from './brn-popover-active-focus';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal="let ctx; container: 'inline'" data-testid="popup">
				<button data-testid="inside">Inside</button>
			</div>
		</div>
	`,
})
class ShadowPopover {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('the focus of a popup in a shadow root (%s)', (_mode, providers) => {
	const hosts: HTMLElement[] = [];

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		for (const host of hosts.splice(0)) host.remove();
	});

	function shadowRoot(): ShadowRoot {
		const host = document.body.appendChild(document.createElement('div'));
		hosts.push(host);
		return host.attachShadow({ mode: 'open' });
	}

	it('reads a focus inside a popup in a shadow root as inside', () => {
		const root = shadowRoot();
		const popup = root.appendChild(document.createElement('div'));
		const button = popup.appendChild(document.createElement('button'));
		button.focus();
		expect(brnActiveFocus(document, popup)).toBe('inside');
	});

	it('reads a focus in a shadow root inside a popup as inside', () => {
		const popup = document.body.appendChild(document.createElement('div'));
		hosts.push(popup);
		const inner = popup.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
		const button = inner.appendChild(document.createElement('button'));
		button.focus();
		expect(brnActiveFocus(document, popup)).toBe('inside');
	});

	it('reads a focus beside a popup in the same shadow root as elsewhere', () => {
		const root = shadowRoot();
		const popup = root.appendChild(document.createElement('div'));
		const beside = root.appendChild(document.createElement('button'));
		beside.focus();
		expect(brnActiveFocus(document, popup)).toBe('elsewhere');
	});

	it('gives the focus back to the trigger when Escape closes a popup that has it', async () => {
		const root = shadowRoot();
		const fixture = TestBed.createComponent(ShadowPopover);
		root.appendChild(fixture.nativeElement);
		await settle(fixture);
		const find = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
		find('trigger')?.click();
		await settle(fixture);
		find('inside')?.focus();
		expect(root.activeElement).toBe(find('inside'));
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(root.activeElement).toBe(find('trigger'));
	});
});
