import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button>before</button>
		<div brnCombobox>
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<button data-testid="inside">inside</button>
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class PopupTabHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="first">first</button>
		<div brnCombobox defaultValue="a">
			<button brnComboboxClear data-testid="clear">clear</button>
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class ClearFirstHost {}

describe('BrnCombobox Tab with the input inside the popup', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function opened(): Promise<void> {
		fixture = TestBed.createComponent(PopupTabHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('input'));
		});
	}

	it('closes the popup and moves to the element after the trigger from the last tabbable part', async () => {
		await opened();
		get('inside').focus();
		await userEvent.tab();
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('after'));
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});
	});

	it('moves back to the trigger with Shift+Tab from the input', async () => {
		await opened();
		await userEvent.tab({ shift: true });
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
	});

	it('moves between the tabbable parts of the popup first', async () => {
		await opened();
		await userEvent.tab();
		await settle(fixture);
		expect(document.activeElement).toBe(get('inside'));
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	describe('opened with ArrowDown, with a clear button before the trigger', () => {
		async function openedByKey(): Promise<void> {
			fixture = TestBed.createComponent(ClearFirstHost);
			await settle(fixture);
			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('input'));
			});
		}

		it('moves to the element after the trigger with Tab', async () => {
			await openedByKey();
			await userEvent.tab();
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('after'));
			});
		});

		it('moves back to the trigger with Shift+Tab', async () => {
			await openedByKey();
			await userEvent.tab({ shift: true });
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
		});
	});
});
