import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="outside-before" />
		<div brnCombobox [open]="open()">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input data-testid="inside-1" />
				<input data-testid="inside-2" />
				<input brnComboboxInput aria-label="Filter" data-testid="filter" />
				<div brnComboboxList><div brnComboboxItem value="close" data-testid="close">Close</div></div>
			</div>
		</div>
		<input data-testid="outside-target" style="display: block; margin-top: 300px" />
	`,
})
class FocusHost {
	public readonly open = signal<boolean | undefined>(undefined);
}

function shown(id: string): boolean {
	return find(id)?.checkVisibility() ?? false;
}

function hiddenFromAssistiveTechnology(element: Element): boolean {
	return element.closest('[aria-hidden="true"], [inert]') !== null;
}

describe('ComboboxPopup.test.tsx › popupFocusConformanceTests with the input inside the popup', () => {
	let fixture: ComponentFixture<FocusHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(FocusHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(shown('close')).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	async function expectFocused(id: string): Promise<void> {
		await until(fixture, () => {
			expect(document.activeElement).toBe(get(id));
		});
	}

	it('focuses the trigger by default [cbx-896]', async () => {
		await userEvent.click(get('close'));
		await expectFocused('trigger');
	});

	it.each([
		{ name: 'shows', closeWith: 'keyboard', focusVisible: true },
		{ name: 'leaves', closeWith: 'pointer', focusVisible: undefined },
	])(
		'$name the focus ring of the trigger it returns to after a $closeWith close [cbx-902]',
		async ({ closeWith, focusVisible }) => {
			get('inside-1').focus();
			const focus = vi.spyOn(get('trigger'), 'focus');
			await (closeWith === 'keyboard' ? userEvent.keyboard('{Escape}') : userEvent.click(get('close')));
			await expectFocused('trigger');
			const options: (FocusOptions & { focusVisible?: boolean }) | undefined = focus.mock.lastCall?.[0];
			expect(options?.focusVisible).toBe(focusVisible);
		},
	);

	it('does not scroll the page to the trigger it returns focus to [cbx-903]', async () => {
		get('inside-1').focus();
		const focus = vi.spyOn(get('trigger'), 'focus');
		await userEvent.keyboard('{Escape}');
		await expectFocused('trigger');
		expect(focus.mock.lastCall?.[0]?.preventScroll).toBe(true);
	});

	it('keeps the content outside the popup exposed to assistive technology while open [cbx-907]', () => {
		expect(hiddenFromAssistiveTechnology(get('outside-target'))).toBe(false);
	});

	it('keeps the popup content exposed to assistive technology while open [cbx-908]', () => {
		for (const id of ['popup', 'inside-1', 'close']) expect(hiddenFromAssistiveTechnology(get(id))).toBe(false);
	});

	it('moves focus from the trigger into the popup on Tab [cbx-909]', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Tab}');
		await expectFocused('inside-1');
	});

	it('closes and moves focus from the trigger to the element before it on Shift+Tab', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expectFocused('outside-before');
		await until(fixture, () => {
			expect(shown('close')).toBe(false);
		});
	});

	it.each([
		{ keys: '{Shift>}{Tab}{/Shift}', to: 'outside-before' },
		{ keys: '{Tab}', to: 'inside-1' },
	])('moves focus from the trigger to $to on Tab while the app keeps the popup open', async ({ keys, to }) => {
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard(keys);
		await expectFocused(to);
		expect(shown('close')).toBe(true);
	});

	it('leaves Tab on the trigger to the browser while the popup is closed', async () => {
		await userEvent.keyboard('{Escape}');
		await expectFocused('trigger');
		await until(fixture, () => {
			expect(shown('close')).toBe(false);
		});
		await userEvent.keyboard('{Tab}');
		await expectFocused('outside-target');
	});

	it('moves focus from the start of the popup back to the trigger on Shift+Tab [cbx-910]', async () => {
		get('inside-1').focus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expectFocused('trigger');
	});

	it('closes and moves focus from the end of the popup to the element after the trigger on Tab [cbx-911]', async () => {
		const last = Array.from(get('popup').querySelectorAll<HTMLElement>('input, button')).at(-1);
		last?.focus();
		expect(document.activeElement).toBe(last);
		await userEvent.keyboard('{Tab}');
		await expectFocused('outside-target');
		await until(fixture, () => {
			expect(shown('close')).toBe(false);
		});
	});
});
