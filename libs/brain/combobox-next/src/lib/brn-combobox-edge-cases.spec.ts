import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField disabled>
			<div brnCombobox>
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">Open</button>
			</div>
		</div>
	`,
})
class FieldDisabledHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="['apple']" [defaultOpen]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class ClosingAfterClearHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [value]="nullValue" [defaultOpen]="true" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="apple" data-testid="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class NullMultipleHost {
	public readonly nullValue = null;
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="groups" [defaultOpen]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let group of groups" brnComboboxGroup [items]="group.items">
						<div brnComboboxGroupLabel [attr.data-testid]="group.value">{{ group.value }}</div>
						<div *brnComboboxCollection="let item of group.items" brnComboboxItem [value]="item">{{ item }}</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupsHost {
	public readonly groups = [
		{ value: 'fruit', items: ['apple'] },
		{ value: 'vegetables', items: ['broccoli'] },
	];
}

describe('ComboboxRoot.test.tsx › Field and coverage edge cases on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('should receive disabled prop from Field.Root [cbx-588]', async () => {
		fixture = TestBed.createComponent(FieldDisabledHost);
		await settle(fixture);
		expect(input().hasAttribute('disabled')).toBe(true);
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('handles closing after a changed query is cleared [cbx-633]', async () => {
		fixture = TestBed.createComponent(ClosingAfterClearHost);
		await settle(fixture);
		await userEvent.type(input(), 'a');
		await userEvent.clear(input());
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(shownOnPage(find('list'))).toBe(false);
		});
	});

	it('normalizes a controlled null value when selecting in multiple mode [cbx-635]', async () => {
		const created = TestBed.createComponent(NullMultipleHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(get('apple'));
		await until(fixture, () => {
			expect(created.componentInstance.values).toContainEqual(['apple']);
		});
	});

	it('omits groups with no matching items [cbx-640]', async () => {
		fixture = TestBed.createComponent(GroupsHost);
		await settle(fixture);
		await userEvent.type(input(), 'app');
		await until(fixture, () => {
			expect(shownOnPage(find('vegetables'))).toBe(false);
		});
		expect(shownOnPage(find('fruit'))).toBe(true);
	});
});
