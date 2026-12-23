import { ChangeDetectionStrategy, Component, type ElementRef, type Type, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { focused, get, pointer, settle, until } from './brn-menu-testing.test';

const EXIT = `
	@keyframes brn-menu-shadow-exit { to { opacity: 0; } }
	[data-ending-style] { animation: brn-menu-shadow-exit 10s linear forwards; }
`;

interface ShadowHost {
	root(): ShadowRoot;
}

function shadowRootOf(host: ElementRef<HTMLElement>): ShadowRoot {
	return host.nativeElement.shadowRoot ?? host.nativeElement.attachShadow({ mode: 'open' });
}

/** A plain menu whose submenu is in a shadow root. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #shadow></div>
		<div brnMenu [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>First</div>
				<div brnSubmenu [open]="open()" (openChange)="open.set($event)">
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal="let _; container: root()" data-testid="submenu">
						<div brnMenuItem data-testid="child">Child</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PlainParent implements ShadowHost {
	public readonly open = signal(false);
	private readonly _host = viewChild.required<ElementRef<HTMLElement>>('shadow');

	public root(): ShadowRoot {
		return shadowRootOf(this._host());
	}
}

/** The same in a filterable menu. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #shadow></div>
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList>
					<div brnMenuItem>First</div>
					<div brnSubmenu #submenu="brnSubmenu">
						<div brnSubmenuTrigger data-testid="more">More</div>
						<div brnMenuPopup *brnMenuPortal="let _; container: root()" data-testid="submenu">
							<div brnMenuItem data-testid="child">Child</div>
							<button data-testid="close" (click)="submenu.api.close()">Close</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class FilterParent implements ShadowHost {
	private readonly _host = viewChild.required<ElementRef<HTMLElement>>('shadow');

	public root(): ShadowRoot {
		return shadowRootOf(this._host());
	}
}

/** A filterable menu and its submenu, both in one shadow root, with a second text field in the menu. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #shadow></div>
		<div brnMenu brnMenuFilterProvider [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal="let _; container: root()" data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<input aria-label="Note" data-testid="note" />
				<div brnMenuList>
					<div brnSubmenu [open]="true">
						<div brnSubmenuTrigger data-testid="more">More</div>
						<div brnMenuPopup *brnMenuPortal="let _; container: root()" data-testid="submenu">
							<div brnMenuItem data-testid="child">Child</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class AllInShadow implements ShadowHost {
	private readonly _host = viewChild.required<ElementRef<HTMLElement>>('shadow');

	public root(): ShadowRoot {
		return shadowRootOf(this._host());
	}
}

describe('the focus of menus in a shadow root', () => {
	let fixture: ComponentFixture<ShadowHost>;

	async function render(type: Type<ShadowHost>): Promise<void> {
		fixture = TestBed.createComponent(type);
		const style = document.createElement('style');
		style.textContent = EXIT;
		await settle(fixture);
		fixture.componentInstance.root().append(style);
	}

	const inside = (id: string): HTMLElement => {
		const found = fixture.componentInstance.root().querySelector<HTMLElement>(`[data-testid="${id}"]`);
		if (found === null) throw new Error(`no ${id} in the shadow root`);
		return found;
	};
	const focusedInside = () => fixture.componentInstance.root().activeElement?.getAttribute('data-testid') ?? null;

	for (const key of ['ArrowLeft', 'Escape']) {
		it(`goes back to the trigger when ${key} closes a plain submenu that animates out`, async () => {
			await render(PlainParent);
			await until(fixture, () => expect(focused()).toBe('popup'));
			await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
			await until(fixture, () => expect(focusedInside()).toBe('child'));
			await press(fixture, `{${key}}`);
			expect(inside('submenu').hasAttribute('data-ending-style')).toBe(true);
			await until(fixture, () => expect(focused()).toBe('more'));
		});

		it(`goes back to the filter input when ${key} closes a submenu that animates out`, async () => {
			await render(FilterParent);
			await until(fixture, () => expect(focused()).toBe('input'));
			await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
			await until(fixture, () => expect(focusedInside()).toBe('child'));
			await press(fixture, `{${key}}`);
			expect(inside('submenu').hasAttribute('data-ending-style')).toBe(true);
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(get('input').getAttribute('aria-activedescendant')).toBe(get('more').id);
		});
	}

	it('goes back to the filter input when the app closes a submenu that animates out', async () => {
		await render(FilterParent);
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focusedInside()).toBe('child'));
		inside('close').click();
		await settle(fixture);
		expect(inside('submenu').hasAttribute('data-ending-style')).toBe(true);
		await until(fixture, () => expect(focused()).toBe('input'));
	});

	it('goes back to the trigger when the app closes a plain submenu by its input', async () => {
		await render(PlainParent);
		await until(fixture, () => expect(focused()).toBe('popup'));
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focusedInside()).toBe('child'));
		if (fixture.componentInstance instanceof PlainParent) fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(inside('submenu').hasAttribute('data-ending-style')).toBe(true);
		await until(fixture, () => expect(focused()).toBe('more'));
	});

	it('stays in a submenu when the mouse crosses the menu it is in', async () => {
		await render(FilterParent);
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focusedInside()).toBe('child'));
		pointer('pointermove', get('popup'));
		expect(focusedInside()).toBe('child');
	});

	it('stays in another field of the menu when the mouse crosses the menu or a submenu trigger', async () => {
		await render(AllInShadow);
		inside('note').focus();
		pointer('pointermove', inside('popup'));
		expect(focusedInside()).toBe('note');
		pointer('pointerenter', inside('more'));
		expect(focusedInside()).toBe('note');
	});
});
