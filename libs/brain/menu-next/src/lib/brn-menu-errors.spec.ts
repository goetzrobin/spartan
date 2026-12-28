import { ChangeDetectionStrategy, Component, ErrorHandler, type Type } from '@angular/core';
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
			<button brnMenuTrigger data-testid="open">Open</button>
			<div brnMenuPopup *brnMenuPortal><div brnMenuRadioItem value="a">A</div></div>
		</div>
	`,
})
class RadioItemHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="open">Open</button>
			<div brnMenuPopup *brnMenuPortal><div brnSubmenuTrigger>More</div></div>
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

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="open">Open</button>
			<div brnMenuPopup *brnMenuPortal><div brnMenuGroupLabel>Label</div></div>
		</div>
	`,
})
class GroupLabelHost {}

function render(host: Type<unknown>): void {
	const fixture = TestBed.createComponent(host);
	fixture.detectChanges();
	fixture.destroy();
}

async function renderOpen(host: Type<unknown>): Promise<string[]> {
	const errors: unknown[] = [];
	TestBed.configureTestingModule({
		providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } }],
		rethrowApplicationErrors: false,
	});
	const fixture = TestBed.createComponent(host);
	fixture.detectChanges();
	document.querySelector<HTMLElement>('[data-testid="open"]')?.click();
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
	fixture.destroy();
	return errors.map((error) => (error instanceof Error ? error.message : String(error)));
}

describe('BrnMenu parts out of place', () => {
	it('throws for a checkbox item indicator outside a checkbox item [menu-129]', () => {
		expect(() => render(CheckboxIndicatorHost)).toThrow(/BrnMenuCheckboxItem/);
	});

	it('throws for an item outside a menu [menu-397]', () => {
		expect(() => render(ItemHost)).toThrow(/BrnMenuStore/);
	});

	it('throws when rendered outside Menu.Group or Menu.RadioGroup [menu-385]', async () => {
		expect(await renderOpen(GroupLabelHost)).toEqual([
			'BrnMenu: brnMenuGroupLabel must be placed inside an element with brnMenuGroup or brnMenuRadioGroup. ' +
				'The label names the group it is placed in. ' +
				'Fix: wrap it and its items in an element with `brnMenuGroup`.',
		]);
	});

	it('throws for a radio item indicator outside a radio item [menu-487]', () => {
		expect(() => render(RadioIndicatorHost)).toThrow(/BrnMenuRadioItem/);
	});

	it('throws for a radio item outside a radio group [menu-491]', async () => {
		expect(await renderOpen(RadioItemHost)).toEqual([expect.stringMatching(/BrnMenuRadioGroup/)]);
	});

	it('throws for a submenu trigger outside a submenu [menu-530]', async () => {
		expect(await renderOpen(SubmenuTriggerHost)).toEqual([
			'BrnMenu: brnSubmenuTrigger must be placed inside an element with brnSubmenu. ' +
				'It opens the submenu it is placed in. ' +
				'Fix: wrap it in an element with `brnSubmenu`.',
		]);
	});

	it('throws for a submenu outside a menu [menu-531]', () => {
		expect(() => render(SubmenuHost)).toThrow('BrnMenu: brnSubmenu must be placed inside the popup of a menu.');
	});

	it('throws for a trigger outside a menu [menu-542, menu-149]', () => {
		expect(() => render(TriggerHost)).toThrow(
			'BrnMenu: brnMenuTrigger must be placed inside an element with brnMenu, or given a handle.',
		);
	});
});
