import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { BrnMenuStore } from './brn-menu-store';
import { focused, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuList data-testid="list">
					<input brnMenuInput aria-label="Filter actions" data-testid="input" />
					<div brnMenuItem>Apple</div>
					<div brnMenuItem>Banana</div>
				</div>
			</div>
		</div>
	`,
})
class InputInListHost {}

describe('an input placed inside the list of a filterable menu', () => {
	it('gives a key the input ignores to the menu once, as a key in the input', async () => {
		const send = vi.spyOn(BrnMenuStore.prototype, 'send');
		const fixture = TestBed.createComponent(InputInListHost);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
		send.mockClear();
		await userEvent.keyboard('{F2}');
		await settle(fixture);
		const keys = send.mock.calls.flatMap(([event]) =>
			event.type === 'input-key-pressed' || event.type === 'focus-off-input' ? [event] : [],
		);
		expect(keys).toEqual([expect.objectContaining({ type: 'input-key-pressed', from: 'input' })]);
		send.mockRestore();
		fixture.destroy();
	});
});
