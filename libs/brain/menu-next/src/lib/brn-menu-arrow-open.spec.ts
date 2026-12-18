import { ChangeDetectionStrategy, Component, Directive, ElementRef, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle } from './brn-menu-testing.test';

@Directive({ selector: '[brnTestDelegatesFocus]' })
class DelegatesFocus {
	constructor() {
		const button = document.createElement('button');
		button.type = 'button';
		button.textContent = 'Archive';
		const host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		host.attachShadow({ mode: 'open', delegatesFocus: true }).append(button);
	}
}

@Component({
	imports: [BrnMenuImports, DelegatesFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			style="width: 120px; margin-top: 200px"
			[style.margin-left.px]="side() === 'right' ? 40 : 240"
			[attr.dir]="dir()"
		>
			<div brnMenu [side]="side()">
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					@if (!noneEnabled()) {
						<button brnMenuItem data-testid="rename">Rename</button>
						<button brnMenuItem data-testid="duplicate">Duplicate</button>
						@if (delegating()) {
							<div brnMenuItem brnTestDelegatesFocus data-testid="archive"></div>
						} @else {
							<button
								brnMenuItem
								data-testid="archive"
								[disabled]="lastDisabled()"
								[style.display]="lastHidden() ? 'none' : null"
							>
								Archive
							</button>
						}
					} @else {
						<button brnMenuItem disabled data-testid="rename">Rename</button>
					}
				</div>
			</div>
		</div>
		<div [style.height.px]="tall() ? 4000 : 0"></div>
	`,
})
class ArrowHost {
	public readonly side = signal<'top' | 'right' | 'bottom' | 'left'>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly lastDisabled = signal(false);
	public readonly lastHidden = signal(false);
	public readonly noneEnabled = signal(false);
	public readonly delegating = signal(false);
	public readonly tall = signal(false);
}

describe('BrnMenu opened with an arrow key', () => {
	let fixture: ComponentFixture<ArrowHost>;
	let host: ArrowHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ArrowHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		window.scrollTo(0, 0);
	});

	async function press(key: string): Promise<void> {
		get('trigger').focus();
		await userEvent.keyboard(`{${key}}`);
		await settle(fixture);
	}

	it('opens a menu below the trigger on its last item on Up Arrow [ngmenu-36]', async () => {
		await press('ArrowUp');
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
		expect(focused()).toBe('archive');
	});

	it('opens a menu below the trigger on its first item on Down Arrow [ngmenu-37]', async () => {
		await press('ArrowDown');
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
		expect(focused()).toBe('rename');
	});

	it('opens a menu above the trigger on its first item on Down Arrow [ngmenu-38]', async () => {
		host.side.set('top');
		await settle(fixture);
		await press('ArrowDown');
		expect(get('menu').getAttribute('data-side')).toBe('top');
		expect(focused()).toBe('rename');
	});

	it('opens a menu above the trigger on its last item on Up Arrow [ngmenu-39]', async () => {
		host.side.set('top');
		await settle(fixture);
		await press('ArrowUp');
		expect(get('menu').getAttribute('data-side')).toBe('top');
		expect(focused()).toBe('archive');
	});

	it('keeps the arrow that opens the menu from scrolling the page [ngmenu-40]', async () => {
		const event = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
		get('trigger').dispatchEvent(event);
		await settle(fixture);
		expect(event.defaultPrevented).toBe(true);
		expect(find('menu')).not.toBeNull();
	});

	it('skips a disabled last item [ngmenu-41]', async () => {
		host.lastDisabled.set(true);
		await settle(fixture);
		await press('ArrowUp');
		expect(focused()).toBe('duplicate');
	});

	it('opens on the first item again after a menu opened on its last [ngmenu-47]', async () => {
		await press('ArrowUp');
		expect(focused()).toBe('archive');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		await press('Enter');
		expect(focused()).toBe('rename');
	});

	it('does not scroll the page to reach the last item [ngmenu-49]', async () => {
		host.tall.set(true);
		await settle(fixture);
		window.scrollTo(0, 0);
		await press('ArrowUp');
		expect(focused()).toBe('archive');
		expect(window.scrollY).toBe(0);
	});

	it('focuses the first item when the last one cannot take focus [ngmenu-51]', async () => {
		host.lastHidden.set(true);
		await settle(fixture);
		await press('ArrowUp');
		expect(focused()).toBe('duplicate');
	});

	it('opens a menu with no enabled item without focusing a disabled one [ngmenu-52]', async () => {
		host.noneEnabled.set(true);
		await settle(fixture);
		await press('ArrowUp');
		expect(find('menu')).not.toBeNull();
		expect(focused()).toBe('menu');
	});

	it('keeps focus in a last item that delegates it to its shadow root [ngmenu-53]', async () => {
		host.delegating.set(true);
		await settle(fixture);
		await press('ArrowUp');
		await settle(fixture, 50);
		const archive = get('archive');
		expect(document.activeElement).toBe(archive);
		expect(archive.shadowRoot?.activeElement).toBe(archive.shadowRoot?.querySelector('button'));
	});

	async function openSideways(side: 'right' | 'left', dir: 'ltr' | 'rtl', key: string): Promise<void> {
		host.side.set(side);
		host.dir.set(dir);
		await settle(fixture);
		await press(key);
		expect(get('menu').getAttribute('data-side')).toBe(side);
	}

	it('keeps Up and Down closed for a menu to the side [ngmenu-42]', async () => {
		host.side.set('right');
		await settle(fixture);
		await press('ArrowUp');
		await press('ArrowDown');
		await settle(fixture, 50);
		expect(find('menu')).toBeNull();
	});

	it('opens a menu to the right on its first item on Right Arrow [ngmenu-43, old-menu-2]', async () => {
		await openSideways('right', 'ltr', 'ArrowRight');
		expect(focused()).toBe('rename');
	});

	it('opens a menu to the left on its first item on Left Arrow [ngmenu-44]', async () => {
		await openSideways('left', 'ltr', 'ArrowLeft');
		expect(focused()).toBe('rename');
	});

	it('opens a menu to the right on Left Arrow in RTL [ngmenu-45]', async () => {
		await openSideways('right', 'rtl', 'ArrowLeft');
		expect(focused()).toBe('rename');
	});

	it('opens a menu to the left on Right Arrow in RTL [ngmenu-46]', async () => {
		await openSideways('left', 'rtl', 'ArrowRight');
		expect(focused()).toBe('rename');
	});
});
