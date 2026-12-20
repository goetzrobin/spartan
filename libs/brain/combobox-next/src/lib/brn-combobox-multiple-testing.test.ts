import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxHighlightDetails } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			multiple
			[defaultValue]="initial()"
			(valueChange)="values.push($event)"
			(itemHighlighted)="highlights.push($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
export class MultiplePopupHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly initial = signal<readonly string[]>(['apple', 'banana']);
	public readonly values: unknown[] = [];
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

export async function brnMultiplePopup(initial: readonly string[]): Promise<ComponentFixture<MultiplePopupHost>> {
	const created = TestBed.createComponent(MultiplePopupHost);
	created.componentInstance.initial.set(initial);
	await settle(created);
	return created;
}

export async function brnOpenedFromTrigger(created: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(created, () => {
		expect(document.activeElement).toBe(input());
	});
}
