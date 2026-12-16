import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSwitchImports } from '../index';
import { BrnSwitch } from './brn-switch';
import { BrnSwitchRoot } from './brn-switch-root';

@Component({
	imports: [BrnSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch
			[class]="null"
			[value]="null"
			[uncheckedValue]="null"
			[aria-label]="null"
			[aria-labelledby]="null"
			[aria-describedby]="null"
		/>
	`,
})
class NullInputs {
	public readonly component = viewChild.required(BrnSwitch);
	public readonly root = viewChild.required(BrnSwitch, { read: BrnSwitchRoot });
}

describe('BrnSwitch inputs without a value', () => {
	it('reads undefined for null, and writes no attribute', () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		const { component, root } = fixture.componentInstance;
		expect(component().class()).toBeUndefined();
		expect([root().value(), root().uncheckedValue(), root().ariaLabel()]).toEqual([undefined, undefined, undefined]);
		expect([root().ariaLabelledby(), root().ariaDescribedby()]).toEqual([undefined, undefined]);
		const button: HTMLElement = fixture.nativeElement.querySelector('[role="switch"]');
		for (const name of ['aria-label', 'aria-labelledby', 'aria-describedby']) {
			expect(button.hasAttribute(name)).toBe(false);
		}
	});
});
