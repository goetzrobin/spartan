import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

function item(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select item spec: no option named "${name}".`);
	return found;
}

async function render<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [value]="null" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="one">one</div>
				<div brnSelectItem value="two">two</div>
			</div>
		</div>
	`,
})
class NullMultipleHost {
	public readonly changes: unknown[] = [];
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="true" defaultValue="b">
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectGroup>
					<div brnSelectGroupLabel>Group one</div>
					@for (itemValue of ordered(); track itemValue) {
						<div brnSelectItem [value]="itemValue">
							<span brnSelectItemText>{{ itemValue }}</span>
						</div>
					}
				</div>
				<div brnSelectGroup>
					<div brnSelectGroupLabel>Group two</div>
					<div brnSelectItem value="z"><span brnSelectItemText>z</span></div>
				</div>
			</div>
		</div>
		<button data-testid="prepend" (click)="items.set(['a', 'b', 'c'])">Prepend</button>
		<button data-testid="reverse" (click)="reversed.set(!reversed())">Reverse</button>
	`,
})
class ReorderHost {
	public readonly items = signal<readonly string[]>(['b', 'c']);
	public readonly reversed = signal(false);
	public readonly ordered = computed(() => (this.reversed() ? [...this.items()].reverse() : this.items()));
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="true" disabled>
			<button brnSelectTrigger><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="one" (click)="clicks.push('one')">one</div>
			</div>
		</div>
	`,
})
class DisabledRootHost {
	public readonly clicks: string[] = [];
}

function rendered(): string[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).map((option) =>
		(option.textContent ?? '').trim(),
	);
}

describe('<Select.Item />', () => {
	it('treats a null value as an empty selection in multiple mode [sel-91]', async () => {
		const fixture = await render(NullMultipleHost);

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(item('one').getAttribute('aria-selected')).toBe('false');
		});

		await userEvent.click(item('one'));
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['one']]);
	});

	it('keeps the selection while grouped items are reordered and inserted [sel-92]', async () => {
		const fixture = await render(ReorderHost);
		await until(fixture, () => {
			expect(rendered()).toEqual(['b', 'c', 'z']);
		});

		get('prepend').click();
		await until(fixture, () => {
			expect(rendered()).toEqual(['a', 'b', 'c', 'z']);
		});

		get('reverse').click();
		await until(fixture, () => {
			expect(rendered()).toEqual(['c', 'b', 'a', 'z']);
			expect(item('b').hasAttribute('data-selected')).toBe(true);
		});
		expect(document.querySelectorAll('[data-selected]')).toHaveLength(1);

		get('reverse').click();
		await until(fixture, () => {
			expect(rendered()).toEqual(['a', 'b', 'c', 'z']);
			expect(item('b').hasAttribute('data-selected')).toBe(true);
		});
		expect(document.querySelectorAll('[data-selected]')).toHaveLength(1);
	});

	it('inherits the disabled state from the root [sel-99]', async () => {
		const fixture = await render(DisabledRootHost);
		await until(fixture, () => {
			expect(item('one').hasAttribute('data-disabled')).toBe(true);
		});

		await userEvent.click(item('one'), { force: true });
		await settle(fixture);

		expect(fixture.componentInstance.clicks).toEqual([]);
		expect(get('value').textContent).toBe('');
	});
});
