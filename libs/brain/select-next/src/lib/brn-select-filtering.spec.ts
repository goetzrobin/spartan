import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFilterFn } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, focused, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider [filter]="filter()">
			<div brnSelect defaultOpen>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<button brnSelectClear aria-label="Clear filter" data-testid="clear"></button>
					<div brnSelectEmpty data-testid="empty">No matches</div>
					<div brnSelectList data-testid="list">
						<div brnSelectItem value="au">Australia</div>
						<div brnSelectItem value="fr">France</div>
						<div brnSelectItem value="de">Germany</div>
						<div brnSelectItem value="jp">Japan</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class CountriesHost {
	public readonly filter = signal<BrnFilterFn | undefined>(undefined);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div brnSelect defaultOpen>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal>
					<input brnSelectInput aria-label="Filter" data-testid="input" />
					<div brnSelectList>
						<div brnSelectItem value="de" label="Deutschland">Germany</div>
						<div brnSelectItem value="fr">France</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class LabelHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div brnSelect defaultOpen>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal>
					<input brnSelectInput aria-label="Filter" data-testid="input" />
					<div brnSelectList>
						<div brnSelectGroup data-testid="europe">
							<div brnSelectGroupLabel>Europe</div>
							<div brnSelectItem value="fr">France</div>
						</div>
						<div brnSelectGroup data-testid="asia">
							<div brnSelectGroupLabel>Asia</div>
							<div brnSelectItem value="jp">Japan</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupsHost {}

function shown(): string[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
		.filter((option) => option.checkVisibility())
		.map((option) => (option.textContent ?? '').trim());
}

async function focusedInput<T>(fixture: ComponentFixture<T>): Promise<void> {
	await until(fixture, () => expect(focused()).toBe('input'));
}

describe('filtering a select', () => {
	it('filters the options and shows the empty state [sel-16]', async () => {
		const fixture = TestBed.createComponent(CountriesHost);
		await focusedInput(fixture);

		await userEvent.keyboard('an');
		await settle(fixture);
		expect(shown()).toEqual(['France', 'Germany', 'Japan']);
		expect(get('empty').textContent?.trim()).toBe('');

		await userEvent.keyboard('x');
		await settle(fixture);
		expect(shown()).toEqual([]);
		expect(get('empty').textContent?.trim()).toBe('No matches');

		await userEvent.click(get('clear'));
		await settle(fixture);
		expect((get('input') as HTMLInputElement).value).toBe('');
		expect(shown()).toHaveLength(4);
		expect(focused()).toBe('input');
	});

	it('hides the clear button while the input is empty and keeps it out of the tab order', async () => {
		const fixture = TestBed.createComponent(CountriesHost);
		await focusedInput(fixture);
		expect(get('clear').checkVisibility()).toBe(false);

		await userEvent.keyboard('a');
		await settle(fixture);

		expect(get('clear').checkVisibility()).toBe(true);
		expect(get('clear')).toHaveAttribute('tabindex', '-1');
		expect(get('clear')).toHaveAttribute('aria-hidden', 'true');
	});

	it('matches items on their label [sel-17]', async () => {
		const fixture = TestBed.createComponent(LabelHost);
		await focusedInput(fixture);

		await userEvent.keyboard('deut');
		await settle(fixture);

		expect(shown()).toEqual(['Germany']);
	});

	it('hides a group whose options are all filtered out [sel-18]', async () => {
		const fixture = TestBed.createComponent(GroupsHost);
		await focusedInput(fixture);

		await userEvent.keyboard('jap');
		await settle(fixture);

		expect(get('europe')).toHaveAttribute('hidden');
		expect(get('asia')).not.toHaveAttribute('hidden');
	});

	it('uses a custom filter function [sel-19]', async () => {
		const fixture = TestBed.createComponent(CountriesHost);
		fixture.componentInstance.filter.set((text, query) => text.toLowerCase().startsWith(query));
		await focusedInput(fixture);

		await userEvent.keyboard('an');
		await settle(fixture);
		expect(shown()).toEqual([]);

		await userEvent.keyboard('{Backspace}{Backspace}ja');
		await settle(fixture);
		expect(shown()).toEqual(['Japan']);
	});

	it('ignores case and accents by default', async () => {
		const fixture = TestBed.createComponent(CountriesHost);
		await focusedInput(fixture);

		await userEvent.keyboard('FRÁ');
		await settle(fixture);

		expect(shown()).toEqual(['France']);
		expect(find('empty')?.textContent?.trim()).toBe('');
	});
});
