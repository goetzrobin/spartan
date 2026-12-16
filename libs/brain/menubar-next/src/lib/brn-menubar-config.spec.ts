import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { BrnMenubarImports } from '../index';

@Directive({ selector: '[brnTestReadSide]', host: { '[attr.data-cfg]': '_api.settings.side()' } })
class ReadSide {
	protected readonly _api = injectBrnPopover();
}
@Component({
	imports: [BrnMenubarImports, BrnMenuImports, ReadSide],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar><div brnMenubarMenu brnTestReadSide data-testid="bar"></div></div>
		<div brnMenu brnTestReadSide data-testid="root"><div brnSubmenu brnTestReadSide data-testid="sub"></div></div>
	`,
})
class SideApp {}

it('turns a root menu by the popover config, but not a menubar menu or a submenu', async () => {
	TestBed.configureTestingModule({ providers: [provideBrnPopoverConfig({ side: 'top' })] });
	const fixture = TestBed.createComponent(SideApp);
	fixture.detectChanges();
	await fixture.whenStable();
	const side = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-cfg');
	expect({ bar: side('bar'), root: side('root'), sub: side('sub') }).toEqual({
		bar: 'bottom',
		root: 'top',
		sub: 'inline-end',
	});
	fixture.destroy();
});
