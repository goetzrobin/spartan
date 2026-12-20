import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox data-testid="root" [defaultValue]="null" (valueChange)="values.push($event)">
			<input hlmComboboxInput data-testid="input" />
			<button hlmComboboxTrigger data-testid="trigger">open</button>
			<div hlmComboboxContent *hlmComboboxPortal data-testid="content">
				<div hlmComboboxEmpty data-testid="empty">None</div>
				<div hlmComboboxList data-testid="list">
					<div hlmComboboxItem value="Apple" data-testid="apple">Apple</div>
					<div hlmComboboxItem value="Banana" data-testid="banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class ComboboxHost {
	public readonly values: unknown[] = [];
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function stable(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('HlmCombobox (next)', () => {
	let fixture: ComponentFixture<ComboboxHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ComboboxHost);
		await stable(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('marks each part with its data-slot and the shadcn classes', async () => {
		expect(get('root').getAttribute('data-slot')).toBe('combobox');
		expect(get('input').getAttribute('data-slot')).toBe('combobox-input');
		expect(get('trigger').classList).toContain('spartan-combobox-trigger');
		await userEvent.click(get('input'));
		await stable(fixture);
		expect(get('content').classList).toContain('spartan-combobox-content');
		expect(get('list').classList).toContain('spartan-combobox-list');
		expect(get('apple').classList).toContain('spartan-combobox-item');
		expect(get('apple').getAttribute('role')).toBe('option');
	});

	it('filters while typing and fills the input with the picked item', async () => {
		await userEvent.type(get('input'), 'ban');
		await stable(fixture);
		expect(get('apple').hidden).toBe(true);
		await userEvent.click(get('banana'));
		await stable(fixture);
		expect(fixture.componentInstance.values).toEqual(['Banana']);
		expect((get('input') as HTMLInputElement).value).toBe('Banana');
	});
});
