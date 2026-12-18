import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton [id]="null" [tabindex]="null">Save</button>
	`,
})
class NullInputs {
	public readonly button = viewChild.required(BrnButton);
}

describe('BrnButton inputs without a value', () => {
	it('reads undefined for null, and keeps the generated id and the tab index of the element', () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		const button = fixture.componentInstance.button();
		expect([button.id(), button.tabIndex()]).toEqual([undefined, undefined]);
		const element: HTMLElement = fixture.nativeElement.querySelector('button');
		expect(element.id).toMatch(/^brn-button-/);
		expect(element.tabIndex).toBe(0);
	});
});
