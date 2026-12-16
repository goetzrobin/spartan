import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggle } from './brn-toggle';

@Component({
	imports: [BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnToggle [aria-label]="unset">Bold</button>
	`,
})
class NullInputs {
	protected readonly unset = null;
	public readonly toggle = viewChild.required(BrnToggle);
}

describe('BrnToggle inputs without a value', () => {
	it('reads undefined for null, and writes no aria-label', () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		expect(fixture.componentInstance.toggle().ariaLabel()).toBeUndefined();
		const button: HTMLElement = fixture.nativeElement.querySelector('button');
		expect(button.hasAttribute('aria-label')).toBe(false);
	});
});
