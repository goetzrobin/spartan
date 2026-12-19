import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggleGroupImports } from '@spartan-ng/brain/toggle-group-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnToggleGroupImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup>
			<button brnToggle value="first" data-testid="first">First</button>
			<div brnMenu [modal]="false">
				<button brnToggle value="open" brnMenuTrigger data-testid="trigger">Open</button>
				<div brnMenuPopup *brnMenuPortal>
					<div brnMenuItem data-testid="item">Item</div>
				</div>
			</div>
			<button brnToggle value="last" data-testid="last">Last</button>
		</div>
	`,
})
class ToggleGroupHost {}

describe('BrnMenuTrigger in a toggle group', () => {
	it('does not move toggle group focus with arrow keys pressed inside the menu [menu-797]', async () => {
		const fixture = TestBed.createComponent(ToggleGroupHost);
		await settle(fixture);

		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('first'));
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(find('item')).not.toBeNull());
		await until(fixture, () => expect(document.activeElement).toBe(get('item')));

		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);

		expect(document.activeElement).toBe(get('item'));
		expect(document.activeElement).not.toBe(get('last'));
		fixture.destroy();
	});
});
