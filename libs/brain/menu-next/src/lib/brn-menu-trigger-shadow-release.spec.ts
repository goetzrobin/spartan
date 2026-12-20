import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal="let ctx; container: container()"></div>
		</div>
	`,
})
class ShadowPortalHost {
	public readonly container = input.required<ShadowRoot>();
}

describe('BrnMenuTrigger, a mouseup after a hover open', () => {
	let shadowHost: HTMLElement;
	let shadowRoot: ShadowRoot;
	let fixture: ComponentFixture<ShadowPortalHost>;

	beforeEach(async () => {
		shadowHost = document.body.appendChild(document.createElement('div'));
		shadowRoot = shadowHost.attachShadow({ mode: 'open' });
		fixture = TestBed.createComponent(ShadowPortalHost, { bindings: [inputBinding('container', () => shadowRoot)] });
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		shadowHost.remove();
	});

	it.each([
		{ name: 'stays open when the mouseup lands inside the popup', insidePopup: true },
		{ name: 'closes when the mouseup lands outside the popup', insidePopup: false },
	])('a hover-opened menu in a shadow root $name [menu-547]', async ({ insidePopup }) => {
		const trigger = get('trigger');
		await userEvent.hover(trigger);
		await until(fixture, () => {
			expect(trigger.getAttribute('aria-expanded')).toBe('true');
		});

		const popup = shadowRoot.querySelector('[role="menu"]');
		expect(popup).not.toBe(null);

		const target = insidePopup && popup !== null ? popup : document.body;
		target.dispatchEvent(
			new MouseEvent('mouseup', { bubbles: true, cancelable: true, composed: true, clientX: 500, clientY: 500 }),
		);
		await settle(fixture);

		expect(trigger.getAttribute('aria-expanded')).toBe(String(insidePopup));
	});
});
