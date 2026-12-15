import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from '../brn-popover';
import { injectBrnPopover } from '../inject-brn-popover';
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

@Directive({ selector: '[brnTestConfig]', providers: [provideBrnPopoverConfig({ side: 'left' })] })
class LeftConfig {}

@Component({
	imports: [Tip, StyledTip, LeftConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestTip data-testid="tip"></div>
		<div brnTestStyledTip data-testid="styled"></div>
		<ng-container brnTestConfig><div brnTestStyledTip data-testid="configured"></div></ng-container>
	`,
})
class Host {}

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('two config layers on one host ($mode)', ({ detection }) => {
	it.each([
		{ id: 'tip', settings: 'top end 1', rule: 'takes the defaults of its own layer' },
		{ id: 'styled', settings: 'top end 4', rule: 'puts the outer layer over the hosted one, per key' },
		{ id: 'configured', settings: 'left end 4', rule: 'puts the provided config over the defaults of both layers' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		fixture.detectChanges();
		expect(document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});
});
