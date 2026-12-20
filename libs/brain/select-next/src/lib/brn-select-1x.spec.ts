import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import {
	type NgFixture,
	closed,
	expanded,
	litIs,
	openWithClick,
	option,
	pick,
	press,
	pressOutside,
	renderNg,
} from './brn-select-ported-host.test';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem [value]="false">false</div>
				<div brnSelectItem [value]="true">true</div>
			</div>
		</div>
	`,
})
class FalsyHost {}

async function verifySetup(fixture: NgFixture): Promise<void> {
	const trigger = get('trigger');
	expect(trigger.getAttribute('role')).toBe('combobox');
	expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
	expect(expanded()).toBe('false');

	await openWithClick(fixture);
	expect(get('popup').getAttribute('role')).toBe('listbox');
	expect(option('Apple').getAttribute('role')).toBe('option');
	expect(option('Apple').getAttribute('aria-selected')).toBe('false');
	expect(option('Apple').getAttribute('aria-disabled')).not.toBe('true');

	await pressOutside(fixture);
	await closed(fixture);
	await until(fixture, () => {
		expect(document.activeElement).toBe(trigger);
	});
}

describe('1.x select.manual.spec.ts and select.spec.ts on the rewrite', () => {
	it('click on trigger should open and close it content [old-sel-31]', async () => {
		const fixture = await renderNg();
		await verifySetup(fixture);

		await openWithClick(fixture);

		await pressOutside(fixture);
		await closed(fixture);
	});

	it('click outside should close the content [old-sel-32]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);

		await pressOutside(fixture);

		await closed(fixture);
	});

	it('second click on trigger should close the content [old-sel-33]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);

		await userEvent.click(get('trigger'));

		await closed(fixture);
	});

	it('should close after selecting an option in single mode [old-sel-34]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);

		await pick(fixture, 'Apple');

		await closed(fixture);
		expect(get('value').textContent).toBe('Apple');
	});

	it('should stay open after selecting an option in multi mode [old-sel-35]', async () => {
		const fixture = await renderNg((host) => host.multiple.set(true));
		await openWithClick(fixture);

		await pick(fixture, 'Apple');
		expect(get('popup').checkVisibility()).toBe(true);
		await pick(fixture, 'Banana');

		expect(get('popup').checkVisibility()).toBe(true);
		expect(get('trigger').textContent).toContain('Apple');
		expect(get('trigger').textContent).toContain('Banana');
		await pressOutside(fixture);
		await closed(fixture);
	});

	it('should stay open after selecting an option in multi mode (2) [old-sel-36]', async () => {
		const fixture = await renderNg((host) => host.multiple.set(true));
		await openWithClick(fixture);

		await pick(fixture, 'Apple');
		await pick(fixture, 'Banana');

		expect(get('popup').checkVisibility()).toBe(true);
		expect(get('trigger').textContent).toContain('Apple');
		expect(get('trigger').textContent).toContain('Banana');
		await userEvent.click(get('trigger'), { force: true });
		await closed(fixture);
	});

	it('should toggle an item on keypress [old-sel-37]', async () => {
		const fixture = await renderNg((host) => host.multiple.set(true));
		await openWithClick(fixture);
		await press(fixture, '{ArrowDown}');
		await litIs(fixture, 'Apple');

		await press(fixture, '{Enter}');
		await until(fixture, () => {
			expect(option('Apple').getAttribute('aria-selected')).toBe('true');
		});
		expect(get('trigger').textContent).toContain('Apple');

		await press(fixture, '{Enter}');
		await until(fixture, () => {
			expect(option('Apple').getAttribute('aria-selected')).toBe('false');
		});
		expect(get('trigger').textContent).not.toContain('Apple');
	});

	it('should not open if disabled [old-sel-38]', async () => {
		const fixture = await renderNg((host) => host.disabled.set(true));
		expect(get('trigger').hasAttribute('disabled')).toBe(true);

		await userEvent.click(get('trigger'), { force: true });
		await settle(fixture, 50);

		expect(expanded()).toBe('false');
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);
	});

	it('should not be able to select a disabled option [old-sel-40]', async () => {
		const fixture = await renderNg((host) => host.disabledOptions.set(['Banana']));
		await openWithClick(fixture);
		expect(option('Apple').hasAttribute('data-disabled')).toBe(false);
		expect(option('Banana').getAttribute('aria-disabled')).toBe('true');
		expect(option('Banana').getAttribute('data-disabled')).toBe('');

		await userEvent.click(option('Banana'), { force: true });
		await settle(fixture);
		expect(fixture.componentInstance.value()).toBe(null);

		await pick(fixture, 'Apple');
		expect(fixture.componentInstance.value()).toBe('Apple');
	});

	it('should select an option with a falsy value on enter keypress [old-sel-46]', async () => {
		const fixture = TestBed.createComponent(FalsyHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(expanded()).toBe('true');
		});
		await settle(fixture);

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.querySelector('[role="option"][data-highlighted]')?.textContent).toBe('false');
		});
		await userEvent.keyboard('{Enter}');

		await until(fixture, () => {
			expect(expanded()).toBe('false');
			expect(find('popup')?.checkVisibility() ?? false).toBe(false);
		});
		expect(get('value').textContent).toBe('false');
	});
});
