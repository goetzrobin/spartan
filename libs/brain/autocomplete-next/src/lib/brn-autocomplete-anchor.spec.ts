import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, settle, until } from './brn-autocomplete-testing.test';

type Layout = 'group' | 'plain' | 'popup';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete align="start" style="margin-left: 60px">
			@switch (layout()) {
				@case ('group') {
					<div brnAutocompleteInputGroup data-testid="group" style="display: flex; width: 300px; padding-left: 40px">
						<input brnAutocompleteInput data-testid="input" style="width: 120px" />
						<button brnAutocompleteTrigger data-testid="trigger">Open</button>
					</div>
				}
				@case ('plain') {
					<input brnAutocompleteInput data-testid="input" style="width: 120px" />
					<button brnAutocompleteTrigger data-testid="trigger" style="width: 60px">Open</button>
				}
				@case ('popup') {
					<div brnAutocompleteInputGroup style="width: 300px; padding-left: 40px">
						<button brnAutocompleteTrigger>First</button>
						<button brnAutocompleteTrigger data-testid="trigger" style="width: 60px">Open</button>
					</div>
				}
			}
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup" style="width: 80px">
				@if (layout() === 'popup') {
					<div brnAutocompleteInputGroup><input brnAutocompleteInput style="width: 40px" /></div>
				}
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class AnchorHost {
	public readonly layout = signal<Layout>('plain');
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete align="start" style="margin-left: 60px">
			<input brnAutocompleteInput data-testid="input" style="width: 120px" />
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocomplete>
				<div brnAutocompleteInputGroup style="width: 300px"><input brnAutocompleteInput /></div>
			</div>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup" style="width: 80px">
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete align="start" style="margin-left: 60px">
			@if (grouped()) {
				<div brnAutocompleteInputGroup data-testid="group" style="width: 300px; height: 20px"></div>
			}
			<input brnAutocompleteInput data-testid="input" style="width: 120px" />
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup" style="width: 80px">
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class LeavingGroupHost {
	public readonly grouped = signal(true);
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete>
			<button brnAutocompleteTrigger data-testid="outer">Outer</button>
			<div brnAutocompletePopup *brnAutocompletePortal style="width: 400px; padding-left: 60px">
				<input brnAutocompleteInput />
				<div brnAutocomplete align="start">
					<div brnAutocompleteInputGroup data-testid="group" style="width: 200px; padding-left: 30px">
						<input brnAutocompleteInput style="width: 80px" />
						<button brnAutocompleteTrigger data-testid="trigger">Open</button>
					</div>
					<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup" style="width: 80px">
						<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class InnerHost {}

describe('the default anchor of the popup, ComboboxPositioner.tsx:52', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create(layout: Layout): Promise<void> {
		const created = TestBed.createComponent(AnchorHost);
		fixture = created;
		created.componentInstance.layout.set(layout);
		await settle(created);
	}

	async function anchoredTo(id: string): Promise<void> {
		await until(fixture, () => {
			const anchor = get(id).getBoundingClientRect();
			expect(get('popup').getBoundingClientRect().left).toBeCloseTo(anchor.left, 0);
			const width = get('popup').parentElement?.style.getPropertyValue('--anchor-width') ?? '';
			expect(Number.parseFloat(width)).toBeCloseTo(anchor.width, 0);
		});
	}

	it('is the input group, when the trigger in it opens the popup', async () => {
		await create('group');
		await userEvent.click(get('trigger'));
		await anchoredTo('group');
	});

	it('is the input group, when typing opens the popup', async () => {
		await create('group');
		await userEvent.type(get('input'), 'o');
		await anchoredTo('group');
	});

	it('is the input without a group, also when the trigger beside it opens the popup', async () => {
		await create('plain');
		await userEvent.click(get('trigger'));
		await anchoredTo('input');
	});

	it('follows the input when its group goes away while the popup is open', async () => {
		const created = TestBed.createComponent(LeavingGroupHost);
		fixture = created;
		await settle(created);
		await userEvent.type(get('input'), 'o');
		await anchoredTo('group');
		created.componentInstance.grouped.set(false);
		await anchoredTo('input');
		created.componentInstance.grouped.set(true);
		await anchoredTo('group');
	});

	it('is the own input group of an autocomplete inside the popup of another one', async () => {
		fixture = TestBed.createComponent(InnerHost);
		await settle(fixture);
		await userEvent.click(get('outer'));
		await until(fixture, () => {
			get('trigger');
		});
		await userEvent.click(get('trigger'));
		await anchoredTo('group');
	});

	it('is the pressed one of two triggers when the input is inside the popup, also with a group around either', async () => {
		await create('popup');
		await userEvent.click(get('trigger'));
		await anchoredTo('trigger');
	});

	it('leaves the input group of a nested autocomplete to that autocomplete', async () => {
		fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await anchoredTo('input');
	});
});
