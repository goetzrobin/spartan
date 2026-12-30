import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="city">City</label>
		<div brnAutocomplete id="city"><input brnAutocompleteInput data-testid="input" /></div>
	`,
})
class StaticHost {}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [id]="id()" style="padding: 40px">
			<input brnAutocompleteInput [id]="inputId()" data-testid="input" />
			<button brnAutocompleteTrigger [id]="triggerId()" data-testid="trigger">Open</button>
			<button brnAutocompleteClear data-testid="clear" style="margin-left: 300px">Clear</button>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="alpha">alpha</div></div>
			</div>
		</div>
	`,
})
class BoundHost {
	public readonly id = signal('first');
	public readonly inputId = signal<string | undefined>(undefined);
	public readonly triggerId = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [id]="id()">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="alpha">alpha</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly id = signal('first');
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete id="city" style="padding: 40px">
			<button brnAutocompleteTrigger data-testid="trigger" style="margin-right: 300px">Open</button>
			@if (hasInput()) {
				<input brnAutocompleteInput data-testid="input" />
			}
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="alpha">alpha</div></div>
			</div>
		</div>
	`,
})
class TriggerFirstHost {
	public readonly hasInput = signal(true);
}

describe('BrnAutocomplete id', () => {
	let fixture: ComponentFixture<unknown>;

	const owners = (id: string): readonly Element[] => Array.from(document.querySelectorAll(`[id="${id}"]`));

	async function bound() {
		const created = TestBed.createComponent(BoundHost);
		fixture = created;
		await settle(created);
		return created.componentInstance;
	}

	function expectAnchoredTo(name: 'input' | 'trigger'): void {
		const popup = get('popup');
		expect(popup.closest('[data-anchor-hidden]')).toBeNull();
		expect(popup.querySelector('[data-anchor-hidden]')).toBeNull();
		const middle = (element: Element): number => {
			const { left, width } = element.getBoundingClientRect();
			return left + width / 2;
		};
		const parts = ['input', 'trigger', 'clear'].filter(
			(part) => document.querySelector(`[data-testid="${part}"]`) !== null,
		);
		const distance = (part: string): number => Math.abs(middle(get(part)) - middle(popup));
		expect([...parts].sort((a, b) => distance(a) - distance(b))[0]).toBe(name);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a plain id to the input alone, so that a label reaches it', async () => {
		fixture = TestBed.createComponent(StaticHost);
		await settle(fixture);
		expect(owners('city')).toEqual([input()]);
		expect(document.querySelector('label')?.control).toBe(input());
	});

	it('gives a bound id to the input alone, also after it changes', async () => {
		const host = await bound();
		expect(owners('first')).toEqual([input()]);
		host.id.set('second');
		await settle(fixture);
		expect(owners('first')).toEqual([]);
		expect(owners('second')).toEqual([input()]);
		expect(owners('first-trigger')).toEqual([]);
		expect(owners('second-trigger')).toEqual([get('trigger')]);
	});

	it('follows an id of the input itself, and gives the id of the root to no element then', async () => {
		const host = await bound();
		host.inputId.set('own');
		await settle(fixture);
		expect(owners('own')).toEqual([input()]);
		expect(owners('first')).toEqual([]);
	});

	it('follows an id of the trigger itself', async () => {
		const host = await bound();
		host.triggerId.set('own');
		await settle(fixture);
		expect(owners('own')).toEqual([get('trigger')]);
		expect(owners('first-trigger')).toEqual([]);
	});

	it('stays open at its input when the id changes meanwhile, also when the trigger opened it', async () => {
		const host = await bound();
		await userEvent.click(get('trigger'));
		await settle(fixture);
		const before = get('popup').getBoundingClientRect().left;
		host.id.set('second');
		await settle(fixture);
		expectAnchoredTo('input');
		expect(get('popup').getBoundingClientRect().left).toBe(before);
	});

	it('opens at the input when the user types after the id changed', async () => {
		const host = await bound();
		host.id.set('second');
		await settle(fixture);
		await userEvent.type(input(), 'a');
		await settle(fixture);
		expectAnchoredTo('input');
	});

	it('gives the id to the trigger when the input is inside the popup, as Base UI does', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		await settle(fixture);
		expect(owners('first')).toEqual([get('trigger')]);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(owners('first')).toEqual([get('trigger')]);
		expect(owners('first-input')).toEqual([input()]);
		created.componentInstance.id.set('second');
		await settle(fixture);
		expect(owners('second')).toEqual([get('trigger')]);
		expect(owners('second-input')).toEqual([input()]);
	});

	describe.each([
		{ arrives: 'with the trigger', late: false },
		{ arrives: 'later', late: true },
	])('with the trigger before an input that arrives $arrives', ({ late }) => {
		async function triggerFirst(): Promise<void> {
			const created = TestBed.createComponent(TriggerFirstHost);
			fixture = created;
			created.componentInstance.hasInput.set(!late);
			await settle(fixture);
			created.componentInstance.hasInput.set(true);
			await settle(fixture);
		}

		it('gives the id to the input alone', async () => {
			await triggerFirst();
			expect(owners('city')).toEqual([input()]);
			expect(owners('city-trigger')).toEqual([get('trigger')]);
		});

		it('opens at the input from the trigger, and closes with a second click on the trigger', async () => {
			await triggerFirst();
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expectAnchoredTo('input');
			await userEvent.click(get('trigger'));
			await settle(fixture);
			await expect.poll(() => document.querySelector('[data-testid="popup"]')).toBeNull();
		});
	});
});
