import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnField, BrnFieldImports, type BrnFieldShowErrors, provideBrnFieldConfig } from '../index';

const RULE: BrnFieldShowErrors = () => true;
const MADE: BrnFieldShowErrors = () => false;

@Directive({
	selector: '[brnTestFactory]',
	providers: [provideBrnFieldConfig({ showErrorsFactory: () => MADE, validationDebounceTime: brnMs(50) })],
})
class FactoryConfig {}

@Directive({ selector: '[brnTestRule]', providers: [provideBrnFieldConfig({ showErrors: RULE })] })
class RuleConfig {}

@Directive({ selector: '[brnTestMode]', providers: [provideBrnFieldConfig({ validationMode: 'onChange' })] })
class ModeConfig {}

@Directive({
	selector: '[brnTestEmpty]',
	providers: [
		provideBrnFieldConfig({
			validationMode: null,
			showErrors: null,
			showErrorsFactory: undefined,
			validationDebounceTime: undefined,
		}),
	],
})
class EmptyConfig {}

@Directive({
	selector: '[brnTestAll]',
	providers: [provideBrnFieldConfig({ validationMode: 'onBlur', showErrors: RULE, showErrorsFactory: () => MADE })],
})
class AllConfig {}

@Component({
	imports: [BrnFieldImports, FactoryConfig, RuleConfig, ModeConfig, EmptyConfig, AllConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="default"></div>
		<div brnTestAll><div brnField data-testid="all"></div></div>
		<div brnTestFactory>
			<div brnField data-testid="factory"></div>
			<div brnTestEmpty><div brnField data-testid="empty"></div></div>
			<div brnTestRule>
				<div brnField data-testid="rule"></div>
				<div brnTestMode><div brnField data-testid="mode"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

describe('provideBrnFieldConfig', () => {
	it.each([
		{ id: 'default', trigger: { kind: 'mode', mode: 'onSubmit' }, debounce: 0, rule: 'the defaults without a config' },
		{ id: 'factory', trigger: { kind: 'rule', shows: MADE }, debounce: 50, rule: 'the rule that the factory makes' },
		{ id: 'empty', trigger: { kind: 'rule', shows: MADE }, debounce: 50, rule: 'the outer values for unset keys' },
		{ id: 'rule', trigger: { kind: 'rule', shows: RULE }, debounce: 50, rule: 'an inner rule over an outer factory' },
		{ id: 'mode', trigger: { kind: 'mode', mode: 'onChange' }, debounce: 50, rule: 'an inner mode over an outer rule' },
		{ id: 'all', trigger: { kind: 'rule', shows: MADE }, debounce: 0, rule: 'the factory when one config sets all' },
	])('gives $rule', ({ id, trigger, debounce }) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		const field = fixture.debugElement
			.query((node) => node.nativeElement.getAttribute?.('data-testid') === id)
			.injector.get(BrnField);
		expect(field.context().trigger).toEqual(trigger);
		expect(field.context().debounce).toBe(debounce);
		fixture.destroy();
	});
});
