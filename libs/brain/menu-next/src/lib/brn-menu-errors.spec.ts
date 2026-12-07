import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnMenuCheckboxItemIndicator></span>
	`,
})
class CheckboxIndicatorHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenuItem>Item</div>
	`,
})
class ItemHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnMenuRadioItemIndicator></span>
	`,
})
class RadioIndicatorHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<div brnMenuContent><div brnMenuRadioItem value="a">A</div></div>
		</div>
	`,
})
class RadioItemHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<div brnMenuContent><div brnSubmenuTrigger>More</div></div>
		</div>
	`,
})
class SubmenuTriggerHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSubmenu></div>
	`,
})
class SubmenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger>Open</button>
	`,
})
class TriggerHost {}

function render(host: Type<unknown>): void {
	const fixture = TestBed.createComponent(host);
	fixture.detectChanges();
	fixture.destroy();
}

describe('BrnMenu parts out of place', () => {
	it('throws for a checkbox item indicator outside a checkbox item [menu-129]', () => {
		expect(() => render(CheckboxIndicatorHost)).toThrow(/BrnMenuCheckboxItem/);
	});

	it('throws for an item outside a menu [menu-397]', () => {
		expect(() => render(ItemHost)).toThrow(/BrnMenuState/);
	});

	it('throws for a radio item indicator outside a radio item [menu-487]', () => {
		expect(() => render(RadioIndicatorHost)).toThrow(/BrnMenuRadioItem/);
	});

	it('throws for a radio item outside a radio group [menu-491]', () => {
		expect(() => render(RadioItemHost)).toThrow(/BrnMenuRadioGroup/);
	});

	it('throws for a submenu trigger outside a submenu [menu-530]', () => {
		expect(() => render(SubmenuTriggerHost)).toThrow(
			'BrnMenu: brnSubmenuTrigger must be placed inside an element with brnSubmenu.',
		);
	});

	it('throws for a submenu outside a menu [menu-531]', () => {
		expect(() => render(SubmenuHost)).toThrow('BrnMenu: brnSubmenu must be placed inside the content of a menu.');
	});

	it('throws for a trigger outside a menu [menu-542]', () => {
		expect(() => render(TriggerHost)).toThrow(/BrnMenuState/);
	});
});
