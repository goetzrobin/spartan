import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (keydown)="outerKeys.push($event.key)">
			<div brnCombobox multiple [defaultValue]="initial()" (valueChange)="values.push($event)">
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class ClosedMultipleHost {
	public readonly initial = signal<readonly string[]>([]);
	public readonly values: unknown[] = [];
	public readonly outerKeys: string[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<div brnCombobox [side]="side()">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList data-testid="list">
						<div brnComboboxItem value="apple">apple</div>
						<div brnComboboxItem value="banana">banana</div>
					</div>
				</div>
			</div>
			<button type="button" data-testid="button">button</button>
		</div>
	`,
})
class OpenableHost {
	public readonly side = signal<'bottom' | 'right'>('bottom');
}

describe('BrnComboboxInput, ported from ComboboxInput.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function closedMultiple(initial: readonly string[]): Promise<ComponentFixture<ClosedMultipleHost>> {
		const created = TestBed.createComponent(ClosedMultipleHost);
		fixture = created;
		created.componentInstance.initial.set(initial);
		await settle(created);
		return created;
	}

	async function openable(side: 'bottom' | 'right'): Promise<ComponentFixture<OpenableHost>> {
		const created = TestBed.createComponent(OpenableHost);
		fixture = created;
		created.componentInstance.side.set(side);
		await settle(created);
		return created;
	}

	it('clears a closed multiple value on Escape and stops propagation [cbx-128]', async () => {
		const created = await closedMultiple(['apple']);
		input().focus();
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(created.componentInstance.values).toEqual([[]]);
		});
		expect(created.componentInstance.outerKeys).toEqual([]);
	});

	it('lets Escape propagate when a closed multiple value is already empty [cbx-129]', async () => {
		const created = await closedMultiple([]);
		input().focus();
		await userEvent.keyboard('{Escape}');
		await settle(created);
		expect(created.componentInstance.outerKeys).toEqual(['Escape']);
	});

	it('closes the popup when tabbing out [cbx-137]', async () => {
		const created = await openable('bottom');
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.tab();
		await until(created, () => {
			expect(document.activeElement).toBe(get('button'));
		});
		await until(created, () => {
			expect(find('list')).toBeNull();
		});
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	});

	it('sets data-popup-side to the current popup side [cbx-138]', async () => {
		const created = await openable('right');
		expect(input().hasAttribute('data-popup-side')).toBe(false);
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
			expect(input().getAttribute('data-popup-side')).toBe('right');
		});
		await userEvent.click(document.body);
		await until(created, () => {
			expect(find('list')).toBeNull();
		});
		expect(input().hasAttribute('data-popup-side')).toBe(false);
	});
});
