import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from '../brn-popover';
import { brnChangeDetectionModes } from '../brn-popover-test-modes';
import { injectBrnPopover, injectBrnPopoverWithSideRule } from '../inject-brn-popover';
import { provideBrnPopoverConfig, provideBrnPopoverConfigLayer } from './brn-popover-settings';

@Directive({
	selector: '[brnTestTip]',
	providers: [
		provideBrnPopoverConfigLayer(() => ({
			set: {},
			defaults: { side: 'top', fallbackAxisSide: 'end', sideOffset: 1 },
		})),
	],
	hostDirectives: [BrnPopover],
	host: { '[attr.data-settings]': '_text()' },
})
class Tip {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		return [this._settings.side(), this._settings.fallbackAxisSide(), this._settings.sideOffset()].join(' ');
	}
}

@Directive({
	selector: '[brnTestStyledTip]',
	providers: [provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: { sideOffset: 4 } }))],
	hostDirectives: [Tip],
})
class StyledTip {}

@Directive({
	selector: '[brnTestBeside]',
	hostDirectives: [BrnPopover],
	host: { '[attr.data-settings]': '_text()' },
})
class Beside {
	private readonly _settings = injectBrnPopoverWithSideRule(() => 'right', 'Beside').settings;
	protected _text(): string {
		return [this._settings.side(), this._settings.align()].join(' ');
	}
}

@Directive({
	selector: '[brnTestStyledBeside]',
	providers: [provideBrnPopoverConfigLayer(() => ({ set: { side: 'top' }, defaults: { align: 'end' } }))],
	hostDirectives: [Beside],
})
class StyledBeside {}

@Directive({
	selector: '[brnTestPlainBeside]',
	providers: [provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: { side: 'top' } }))],
	hostDirectives: [Beside],
})
class PlainBeside {}

@Directive({ selector: '[brnTestConfig]', providers: [provideBrnPopoverConfig({ side: 'left' })] })
class LeftConfig {}

@Component({
	imports: [Tip, StyledTip, Beside, StyledBeside, PlainBeside, LeftConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestTip data-testid="tip"></div>
		<div brnTestStyledTip data-testid="styled"></div>
		<ng-container brnTestConfig><div brnTestStyledTip data-testid="configured"></div></ng-container>
		<ng-container brnTestConfig><div brnTestBeside data-testid="rule"></div></ng-container>
		<ng-container brnTestConfig><div brnTestStyledBeside data-testid="own"></div></ng-container>
		<div brnTestPlainBeside data-testid="rule-over-default"></div>
	`,
})
class Host {}

describe.each(brnChangeDetectionModes)('two config layers on one host (%s)', (_mode, providers) => {
	it.each([
		{ id: 'tip', settings: 'top end 1', rule: 'takes the defaults of its own layer' },
		{ id: 'styled', settings: 'top end 4', rule: 'puts the outer layer over the hosted one, per key' },
		{ id: 'configured', settings: 'left end 4', rule: 'puts the provided config over the defaults of both layers' },
		{ id: 'rule', settings: 'right center', rule: 'keeps a side rule over the provided config' },
		{ id: 'own', settings: 'top end', rule: 'puts the set side of its own layer over the side rule' },
		{ id: 'rule-over-default', settings: 'right center', rule: 'keeps a side rule over the default of a layer' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		fixture.detectChanges();
		expect(document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});
});
