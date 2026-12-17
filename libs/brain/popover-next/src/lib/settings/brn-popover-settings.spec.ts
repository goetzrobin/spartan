import { ChangeDetectionStrategy, Component, Directive, Injector, inject, input } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnPopoverImports } from '../../index';
import { BrnPopover } from '../brn-popover';
import { brnChangeDetectionModes } from '../brn-popover-test-modes';
import { injectBrnPopover } from '../inject-brn-popover';
import type { BrnSide } from '../positioning/brn-placement';
import { provideBrnPopoverConfig } from './brn-popover-settings';

@Directive({
	selector: '[brnTestDsMenu]',
	hostDirectives: [{ directive: BrnPopover, inputs: ['side'] }],
})
class DsMenu {
	public readonly popover = injectBrnPopover(
		{ sideOffset: () => 4, align: () => 'start' },
		{ overridable: ['side', 'sideOffset'], name: 'DsMenu' },
	);
}

@Directive({ selector: '[brnTestAccountMenu]', hostDirectives: [DsMenu] })
class AppAccountMenu {
	public readonly side = input<BrnSide | undefined>(undefined);
	public readonly popover = injectBrnPopover(
		{ sideOffset: () => 0, side: (below) => this.side() ?? below },
		{ name: 'AppAccountMenu' },
	);
}

@Directive({ selector: '[brnTestLockedMenu]', hostDirectives: [DsMenu] })
class AppLockedMenu {
	public readonly popover = injectBrnPopover({ align: () => 'end' }, { name: 'AppLockedMenu' });
}

@Directive({ selector: '[brnTestRelativeMenu]', hostDirectives: [DsMenu] })
class AppRelativeMenu {
	public readonly popover = injectBrnPopover(
		{ sideOffset: (below) => (typeof below === 'number' ? below + 7 : below) },
		{ name: 'AppRelativeMenu' },
	);
}

@Component({
	imports: [BrnPopoverImports, DsMenu, AppAccountMenu, AppRelativeMenu],
	providers: [provideBrnPopoverConfig({ sideOffset: 10 })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover id="plain"></div>
		<div brnTestDsMenu id="ds"></div>
		<div brnTestAccountMenu id="account"></div>
		<div brnTestAccountMenu side="top" id="bound"></div>
		<div brnTestRelativeMenu id="relative"></div>
		<div brnPopover sideOffset="2" id="template"></div>
	`,
})
class LayersHost {}

@Component({
	imports: [AppLockedMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestLockedMenu></div>
	`,
})
class LockedHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [sideOffset]="value"></div>
	`,
})
class BadInputHost {
	public value: unknown = 'abc';
}

@Directive({ selector: '[brnTestLateSettings]' })
class LateSettings {
	private readonly _injector = inject(Injector);

	addLate(): void {
		injectBrnPopover({ side: () => 'top' }, { injector: this._injector });
	}
}

@Component({
	imports: [BrnPopoverImports, LateSettings],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnTestLateSettings></div>
	`,
})
class LateHost {}

type LayerName = 'plain' | 'ds' | 'account' | 'bound' | 'relative' | 'template';

function layers(): (name: LayerName) => BrnPopover {
	const fixture = TestBed.createComponent(LayersHost);
	fixture.detectChanges();
	return (name) => fixture.debugElement.query(By.css(`#${name}`)).injector.get(BrnPopover);
}

describe.each(brnChangeDetectionModes)('BrnPopover settings (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('resolves each layer in order: template, outer, inner, config, default [ngp-61]', () => {
		const popover = layers();
		const offset = (name: LayerName) => popover(name).api.settings.sideOffset();
		expect([offset('plain'), offset('ds'), offset('account'), offset('template')]).toEqual([10, 4, 0, 2]);
	});

	it('changes keys independently, so the outer layer keeps the inner alignment', () => {
		const popover = layers();
		expect(popover('account').api.settings.align()).toBe('start');
		expect(popover('plain').api.settings.align()).toBe('center');
	});

	it('lets a component built on the design system take its own input and pass it in as a layer', () => {
		const popover = layers();
		expect([popover('account').api.settings.side(), popover('bound').api.settings.side()]).toEqual(['bottom', 'top']);
	});

	it('passes the value from the layers below to a layer function', () => {
		expect(layers()('relative').api.settings.sideOffset()).toBe(11);
	});

	it('throws when a component changes a setting the design system locked', () => {
		expect(() => TestBed.createComponent(LockedHost)).toThrow(
			'BrnPopover: AppLockedMenu sets "align", but DsMenu does not allow it. DsMenu allows only side, sideOffset. ' +
				'Fix: remove `align` from the settings of AppLockedMenu.',
		);
	});

	it('throws when settings arrive after creation', () => {
		const fixture = TestBed.createComponent(LateHost);
		fixture.detectChanges();
		const late = fixture.debugElement.children[0]?.injector.get(LateSettings);
		expect(() => late?.addLate()).toThrow(/is not a directive on the popover's own element, created with it/);
	});

	it('throws with a clear message outside a field or constructor', () => {
		expect(() => injectBrnPopover()).toThrow(
			'injectBrnPopover() must be called in a field or constructor, or given { injector }.',
		);
	});

	it('throws on an offset that is not a number', () => {
		TestBed.configureTestingModule({ providers: [{ provide: ComponentFixtureAutoDetect, useValue: false }] });
		const fixture = TestBed.createComponent(BadInputHost);
		expect(() => fixture.detectChanges()).toThrow('BrnPopover: sideOffset must be a number of pixels, got "abc".');
	});
});
