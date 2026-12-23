import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" />
		<div brnCombobox [open]="true">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="last" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
		<input data-testid="after" />
	`,
})
class ComboboxHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" />
		<div brnPopover [open]="true">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><input data-testid="last" /></div>
		</div>
		<input data-testid="after" />
	`,
})
class PopoverHost {}

describe('Tab out of a popup that the app keeps open', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ name: 'combobox', host: ComboboxHost, from: 'last', keys: '{Tab}', to: 'after' },
		{ name: 'combobox', host: ComboboxHost, from: 'trigger', keys: '{Shift>}{Tab}{/Shift}', to: 'before' },
		{ name: 'popover', host: PopoverHost, from: 'trigger', keys: '{Shift>}{Tab}{/Shift}', to: 'before' },
	])('$name: moves from $from to $to and leaves the popup open', async ({ host, from, keys, to }) => {
		fixture = TestBed.createComponent<unknown>(host);
		await settle(fixture);
		get(from).focus();
		await userEvent.keyboard(keys);
		await until(fixture, () => {
			expect(document.activeElement).toBe(get(to));
		});
		expect(get('popup').checkVisibility()).toBe(true);
	});
});
