import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import {
	BrnCommandImports,
	type BrnCommandSearchChangeDetails,
	type BrnCommandSelectDetails,
	type BrnCommandValueChangeDetails,
} from '../index';
import { all, input, one, press, selected, settle, shown, type } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCommand
			[disabled]="disabled()"
			(searchChangeDetails)="searches.push($event)"
			(valueChangeDetails)="values.push($event)"
		>
			<input brnCommandInput />
			<div brnCommandList>
				<div brnCommandItem (selectedDetails)="selections.push($event)">Calendar</div>
				<div brnCommandItem disabled>Search Emoji</div>
				<div brnCommandItem (selectedDetails)="selections.push($event)">Calculator</div>
				<div brnCommandSeparator data-testid="separator"></div>
				<div brnCommandItem (selectedDetails)="selections.push($event)">Billing</div>
			</div>
		</div>
	`,
})
class OwnHost {
	public readonly disabled = signal(false);
	public readonly searches: BrnCommandSearchChangeDetails[] = [];
	public readonly values: BrnCommandValueChangeDetails[] = [];
	public readonly selections: BrnCommandSelectDetails[] = [];
}

@Component({
	imports: [BrnCommandImports, ReactiveFormsModule, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand data-testid="reactive" [formControl]="control">
			<input brnCommandInput data-testid="reactive-input" />
			<div brnCommandList>
				<div brnCommandItem>Profile</div>
				<div brnCommandItem>Search Emoji</div>
				<div brnCommandItem>Settings</div>
			</div>
		</div>
		<div brnCommand data-testid="model" [(ngModel)]="text">
			<input brnCommandInput data-testid="model-input" />
			<div brnCommandList>
				<div brnCommandItem>Profile</div>
				<div brnCommandItem>Settings</div>
			</div>
		</div>
	`,
})
class FormHost {
	public readonly control = new FormControl('R');
	public text = 'S';
}

async function render() {
	const fixture = TestBed.createComponent(OwnHost);
	await settle(fixture);
	return fixture;
}

describe('command: own behaviour', () => {
	it('selects the highlighted item on Enter, with the reason [cmd-7]', async () => {
		const fixture = await render();
		await press(fixture, '{ArrowDown}{Enter}');
		expect(fixture.componentInstance.selections).toEqual([{ value: 'Calculator', reason: 'enter-key' }]);
		await userEvent.click(one('[data-value="Billing"]'));
		expect(fixture.componentInstance.selections.at(-1)).toEqual({ value: 'Billing', reason: 'item-press' });
	});

	it('reports every search and highlight change with its reason', async () => {
		const fixture = await render();
		await type(fixture, 'b');
		expect(fixture.componentInstance.searches).toEqual([{ value: 'b', reason: 'input-change' }]);
		expect(fixture.componentInstance.values.at(-1)).toEqual({ value: 'Billing', reason: 'none' });
		await userEvent.clear(input());
		await settle(fixture);
		expect(fixture.componentInstance.searches.at(-1)).toEqual({ value: '', reason: 'input-clear' });
		await press(fixture, '{ArrowDown}');
		expect(fixture.componentInstance.values.at(-1)).toEqual({ value: 'Calculator', reason: 'keyboard' });
	});

	it('hides the separators while a query filters [cmd-8]', async () => {
		const fixture = await render();
		expect(shown('[data-testid="separator"]')).toHaveLength(1);
		await type(fixture, 'cal');
		expect(shown('[data-testid="separator"]')).toHaveLength(0);
	});

	it('disables the input and every item while the command is disabled [cmd-13]', async () => {
		const fixture = await render();
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		expect(input().disabled).toBe(true);
		expect(all('[brnCommandItem]').every((item) => item.getAttribute('aria-disabled') === 'true')).toBe(true);
		await userEvent.click(one('[data-value="Billing"]'), { force: true });
		expect(fixture.componentInstance.selections).toEqual([]);
	});

	it('keeps the highlight when the pointer moves over an item while the command is disabled [cmd-13]', async () => {
		const fixture = await render();
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		await userEvent.hover(one('[data-value="Billing"]'), { force: true });
		await settle(fixture);
		expect(selected()?.getAttribute('data-value')).toBe('Calendar');
		fixture.componentInstance.disabled.set(false);
		await settle(fixture);
		await userEvent.hover(one('[data-value="Calculator"]'));
		await settle(fixture);
		expect(selected()?.getAttribute('data-value')).toBe('Calculator');
	});

	it('binds the search with a reactive form or ngModel and filters the items [cmd-14, old-cmd-6, old-cmd-7]', async () => {
		const fixture = TestBed.createComponent(FormHost);
		await settle(fixture);
		const reactive = (one('[data-testid="reactive-input"]') as HTMLInputElement).value;
		expect(reactive).toBe('R');
		expect(shown('[data-testid="reactive"] [brnCommandItem]').map((item) => item.textContent?.trim())).toEqual([
			'Profile',
			'Search Emoji',
		]);
		expect(shown('[data-testid="model"] [brnCommandItem]').map((item) => item.textContent?.trim())).toEqual([
			'Settings',
		]);
		await userEvent.type(one('[data-testid="reactive-input"]'), 'o');
		await settle(fixture);
		expect(fixture.componentInstance.control.value).toBe('Ro');
		fixture.componentInstance.control.setValue('');
		await settle(fixture);
		expect(shown('[data-testid="reactive"] [brnCommandItem]')).toHaveLength(3);
		expect(selected()?.textContent?.trim()).toBe('Profile');
	});
});

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand>
			<input brnCommandInput />
			<div brnCommandList data-testid="list" style="height: 60px; overflow-y: auto">
				@for (item of items; track item) {
					<div brnCommandItem style="height: 30px">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ScrollHost {
	public readonly items = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
}

describe('command: scrolling', () => {
	it('scrolls the item a key highlights into view, and leaves the scroll alone on hover [cmd-11]', async () => {
		const fixture = TestBed.createComponent(ScrollHost);
		await settle(fixture);
		const list = one('[data-testid="list"]');
		await press(fixture, '{ArrowUp}');
		expect(selected()?.textContent?.trim()).toBe('Six');
		expect(list.scrollTop).toBeGreaterThan(0);
		list.scrollTop = 0;
		await userEvent.hover(one('[data-value="Two"]'));
		await settle(fixture);
		expect(selected()?.textContent?.trim()).toBe('Two');
		expect(list.scrollTop).toBe(0);
	});
});
