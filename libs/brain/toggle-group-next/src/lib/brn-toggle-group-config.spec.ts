import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggleGroup, BrnToggleGroupImports, provideBrnToggleGroupConfig } from '../index';

@Directive({
	selector: '[brnTestOuter]',
	providers: [provideBrnToggleGroupConfig({ multiple: true, nullable: false, orientation: 'vertical' })],
})
class OuterConfig {}

@Directive({
	selector: '[brnTestInner]',
	providers: [provideBrnToggleGroupConfig({ nullable: true, orientation: undefined, loopFocus: false })],
})
class InnerConfig {}

@Component({
	imports: [BrnToggleGroupImports, OuterConfig, InnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup data-testid="default"></div>
		<div brnTestOuter>
			<div brnToggleGroup data-testid="outer"></div>
			<div brnToggleGroup [multiple]="false" nullable orientation="horizontal" data-testid="input"></div>
			<div brnTestInner><div brnToggleGroup data-testid="inner"></div></div>
		</div>
	`,
})
class ConfigHost {}

describe('provideBrnToggleGroupConfig', () => {
	it.each([
		{ id: 'default', settings: [false, true, 'horizontal', true], rule: 'the defaults without a config' },
		{ id: 'outer', settings: [true, false, 'vertical', true], rule: 'the keys that the config sets' },
		{ id: 'inner', settings: [true, true, 'vertical', false], rule: 'the outer value of each key that is not set' },
		{ id: 'input', settings: [false, true, 'horizontal', true], rule: 'the inputs over the config' },
	])('gives $rule', ({ id, settings }) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		const group = fixture.debugElement
			.query((node) => node.nativeElement.getAttribute?.('data-testid') === id)
			.injector.get(BrnToggleGroup);
		const { multiple, nullable, orientation, loopFocus } = group.settings;
		expect([multiple(), nullable(), orientation(), loopFocus()]).toEqual(settings);
		expect(group.isMultiple()).toBe(settings[0]);
		fixture.destroy();
	});
});
