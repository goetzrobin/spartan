import { inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	clickMouse,
	find,
	get,
	MenuDismissHost,
	MenuShadowHost,
	reasons,
	settle,
	touch,
	touchAt,
	until,
} from './brn-menu-dismiss-testing.test';

describe('BrnMenu popup dismiss conformance, touch', () => {
	let fixture: ComponentFixture<MenuDismissHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(MenuDismissHost);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not cancel the default action of an outside touchmove [menu-819]', () => {
		const outside = get('outside');
		touch(outside, 'touchstart', touchAt(outside, 0));

		const notCanceled = touch(outside, 'touchmove', touchAt(outside, 12));

		expect(notCanceled).toBe(true);
	});
});

describe('BrnMenu popup dismiss conformance, shadow root', () => {
	let shadowHost: HTMLElement;
	let shadowRoot: ShadowRoot;
	let fixture: ComponentFixture<MenuShadowHost>;

	beforeEach(() => {
		shadowHost = document.body.appendChild(document.createElement('div'));
		shadowRoot = shadowHost.attachShadow({ mode: 'open' });
		fixture = TestBed.createComponent(MenuShadowHost, { bindings: [inputBinding('container', () => shadowRoot)] });
		shadowRoot.appendChild(fixture.nativeElement);
	});

	afterEach(() => {
		fixture.destroy();
		shadowHost.remove();
	});

	const inShadow = (id: string) => shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);

	it.each([
		{ name: 'another element in the same shadow root', target: () => inShadow('outside') },
		{ name: 'the page outside the shadow root', target: () => document.body },
	])('closes on a press on $name when rendered in a shadow root [menu-817]', async ({ target }) => {
		await settle(fixture);
		const trigger = inShadow('trigger');
		if (trigger === null) throw new Error('no trigger in the shadow root');
		clickMouse(trigger);
		await until(fixture, () => inShadow('popup') !== null);
		const shadowed = fixture.componentInstance;
		shadowed.changes.splice(0);
		const pressed = target();
		if (pressed === null) throw new Error('no press target');

		clickMouse(pressed);

		expect(reasons(shadowed.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		expect(shadowed.changes[0]?.triggerId).toBe(trigger.id);
	});
});
