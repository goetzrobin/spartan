import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSeparator, type BrnSeparatorOrientation, provideBrnSeparatorConfig } from '../index';

@Directive({
	selector: '[brnTestOuter]',
	providers: [provideBrnSeparatorConfig({ orientation: 'vertical', decorative: true })],
})
class OuterConfig {}

@Directive({
	selector: '[brnTestInner]',
	providers: [provideBrnSeparatorConfig({ orientation: undefined, decorative: false })],
})
class InnerConfig {}

@Component({
	imports: [BrnSeparator, OuterConfig, InnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSeparator data-testid="default"></div>
		<div brnTestOuter>
			<div brnSeparator [orientation]="orientation()" data-testid="outer"></div>
			<div brnSeparator orientation="horizontal" [decorative]="false" data-testid="input"></div>
			<div brnTestInner><div brnSeparator data-testid="inner"></div></div>
		</div>
	`,
})
class ConfigHost {
	public readonly orientation = signal<BrnSeparatorOrientation | undefined>(undefined);
}

describe('provideBrnSeparatorConfig', () => {
	it.each([
		{ id: 'default', marks: ['horizontal', 'separator'], rule: 'the defaults without a config' },
		{ id: 'outer', marks: ['vertical', 'none'], rule: 'the config, also for a bound orientation without a value' },
		{ id: 'inner', marks: ['vertical', 'separator'], rule: 'the outer value of each key that is not set' },
		{ id: 'input', marks: ['horizontal', 'separator'], rule: 'the inputs over the config' },
	])('gives $rule', ({ id, marks }) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		const element = document.querySelector(`[data-testid="${id}"]`);
		expect([element?.getAttribute('data-orientation'), element?.getAttribute('role')]).toEqual(marks);
		fixture.destroy();
	});
});
