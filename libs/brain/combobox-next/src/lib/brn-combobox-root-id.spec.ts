import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="fruit">Fruit</label>
		<div brnCombobox id="fruit">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class PlainIdHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [id]="id()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger"></button>
		</div>
	`,
})
class BoundIdHost {
	public readonly id = signal('first');
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" [id]="id() + '-text'" />
			<button brnComboboxTrigger data-testid="trigger" [id]="id() + '-button'"></button>
		</div>
	`,
})
class PartIdHost {
	public readonly id = signal('first');
}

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
class PopupInputHost {
	public readonly id = signal('first');
}

function owners(id: string): Element[] {
	return Array.from(document.querySelectorAll(`[id="${id}"]`));
}

describe('BrnCombobox root id', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a plain id to the input only, so that a label finds the input', async () => {
		fixture = TestBed.createComponent(PlainIdHost);
		await settle(fixture);
		expect(owners('fruit')).toEqual([input()]);
		expect(document.querySelector('label')?.control).toBe(input());
	});

	it('moves a bound id with its binding, on the input and the trigger', async () => {
		const created = TestBed.createComponent(BoundIdHost);
		fixture = created;
		await settle(fixture);
		expect(owners('first')).toEqual([input()]);
		expect(owners('first-trigger')).toEqual([get('trigger')]);
		created.componentInstance.id.set('second');
		await settle(fixture);
		expect(owners('second')).toEqual([input()]);
		expect(owners('second-trigger')).toEqual([get('trigger')]);
		expect(owners('first')).toEqual([]);
	});

	it('moves the id of the input and of the trigger when their own binding changes', async () => {
		const created = TestBed.createComponent(PartIdHost);
		fixture = created;
		await settle(fixture);
		expect(owners('first-text')).toEqual([input()]);
		expect(owners('first-button')).toEqual([get('trigger')]);
		created.componentInstance.id.set('second');
		await settle(fixture);
		expect(owners('second-text')).toEqual([input()]);
		expect(owners('second-button')).toEqual([get('trigger')]);
	});

	it('moves the ids of an open popup whose input is inside, and stays open', async () => {
		const created = TestBed.createComponent(PopupInputHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(owners('first')).toEqual([get('trigger')]);
		expect(owners('first-input')).toEqual([input()]);
		created.componentInstance.id.set('second');
		await settle(fixture);
		expect(owners('second')).toEqual([get('trigger')]);
		expect(owners('second-input')).toEqual([input()]);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
});
