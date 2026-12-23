import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [id]="id()">
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class InputInPopupHost {
	public readonly id = signal('first');
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [id]="id()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class InputBesideTriggerHost {
	public readonly id = signal('first');
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" [id]="id() + '-text'" />
			<button brnComboboxTrigger data-testid="trigger" [id]="id() + '-button'">open</button>
		</div>
	`,
})
class PartIdHost {
	public readonly id = signal('first');
}

describe('BrnCombobox id changed while closed', () => {
	let fixture: ComponentFixture<{ id: ReturnType<typeof signal<string>> }>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ host: InputBesideTriggerHost, input: 'second', trigger: 'second-trigger' },
		{ host: PartIdHost, input: 'second-text', trigger: 'second-button' },
	])('moves the id of the input and of the trigger ($input)', async (ids) => {
		fixture = TestBed.createComponent<{ id: ReturnType<typeof signal<string>> }>(ids.host);
		await settle(fixture);
		fixture.componentInstance.id.set('second');
		await settle(fixture);
		expect(input().id).toBe(ids.input);
		expect(get('trigger').id).toBe(ids.trigger);
	});
});

describe('BrnCombobox id changed while the popup is open', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function openedThenRenamed(host: Type<{ id: ReturnType<typeof signal<string>> }>): Promise<void> {
		const created = TestBed.createComponent(host);
		fixture = created;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		});
		created.componentInstance.id.set('second');
		await settle(fixture);
		await settle(fixture);
	}

	it('keeps the popup at its trigger', async () => {
		await openedThenRenamed(InputInPopupHost);
		expect(get('trigger').id).toBe('second');
		expect(input().id).toBe('second-input');
		expect(document.querySelector('[data-anchor-hidden]')).toBeNull();
	});

	it.each([InputInPopupHost, InputBesideTriggerHost])('still closes with a click on the trigger (%o)', async (host) => {
		await openedThenRenamed(host);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});
	});
});
