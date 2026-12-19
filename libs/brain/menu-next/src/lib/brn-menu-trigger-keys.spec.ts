import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<button data-testid="before">Before</button>
			<div brnMenu [modal]="modal()">
				@if (native()) {
					<button brnMenuTrigger data-testid="trigger">Toggle</button>
				} @else {
					<span brnMenuTrigger data-testid="trigger">Toggle</span>
				}
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<button brnMenuItem data-testid="item">Item</button>
				</div>
			</div>
		</div>
	`,
})
class TriggerKeysHost {
	public readonly modal = signal(true);
	public readonly native = signal(true);
}

describe('BrnMenuTrigger keys', () => {
	let fixture: ComponentFixture<TriggerKeysHost>;
	let host: TriggerKeysHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TriggerKeysHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([true, false])(
		'moves focus to the element before the open trigger on Shift+Tab and closes, modal=%s [menu-543]',
		async (modal) => {
			host.modal.set(modal);
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(focused()).toBe('menu');
			});

			get('trigger').focus();
			await settle(fixture);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

			await until(fixture, () => {
				expect(focused()).toBe('before');
			});
			await until(fixture, () => {
				expect(find('menu')).toBeNull();
			});
		},
	);

	it.each([
		{ buttonType: 'native', key: 'ArrowUp' },
		{ buttonType: 'native', key: 'ArrowDown' },
		{ buttonType: 'non-native', key: 'ArrowUp' },
		{ buttonType: 'non-native', key: 'ArrowDown' },
		{ buttonType: 'non-native', key: 'Enter' },
		{ buttonType: 'non-native', key: 'Space' },
	] as const)(
		'opens the menu when $key is pressed on a $buttonType trigger [menu-548]',
		async ({ buttonType, key }) => {
			host.native.set(buttonType === 'native');
			await settle(fixture);
			const trigger = get('trigger');
			expect(trigger.tagName).toBe(buttonType === 'native' ? 'BUTTON' : 'SPAN');
			trigger.focus();

			await userEvent.keyboard(`[${key}]`);

			await until(fixture, () => {
				expect(find('menu')).not.toBeNull();
			});
			expect(get('menu').getAttribute('role')).toBe('menu');
		},
	);
});
