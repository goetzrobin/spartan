import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger [openOnHover]="true" [delay]="0" data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"></div>
		</div>
	`,
})
class HoverHost {}

afterEach(() => {
	vi.restoreAllMocks();
});

it('stops listening for the mouseup of its page once it is gone [menu-546]', async () => {
	const added = vi.spyOn(document, 'addEventListener');
	const removed = vi.spyOn(document, 'removeEventListener');
	const fixture = TestBed.createComponent(HoverHost);
	await settle(fixture);
	await userEvent.hover(get('trigger'));
	await until(fixture, () => expect(find('popup')).not.toBeNull());
	const listeners = (calls: readonly (readonly unknown[])[]) =>
		calls.flatMap(([type, listener]) => (type === 'mouseup' ? [listener] : []));
	const listening = listeners(added.mock.calls);
	expect(listening.length).toBeGreaterThan(0);

	fixture.destroy();
	expect(listeners(removed.mock.calls)).toEqual(expect.arrayContaining(listening));
});
