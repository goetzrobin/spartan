import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

const HOVER_NEVER_OPENS = 600_000;
const HOVER_DELAY = 50;

const fadingContent =
	'.content { transition: opacity 400ms !important } .content[data-starting-style], .content[data-ending-style] { opacity: 0 }';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[value]="value()"
			[defaultValue]="defaultValue()"
			[keepMounted]="kept()"
			[delay]="delay()"
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="products">
					<button brnNavigationMenuTrigger data-testid="products">Products</button>
					<ng-template brnNavigationMenuContent>
						@if (marked()) {
							<div brnNavigationMenuContentElement class="content" data-testid="products-content" style="width: 200px">
								<a href="#products" data-testid="products-link">Products</a>
							</div>
						} @else {
							<div data-testid="products-content" style="width: 200px">Products</div>
						}
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="docs">
					<button brnNavigationMenuTrigger data-testid="docs">Docs</button>
					<ng-template brnNavigationMenuContent>
						<div brnNavigationMenuContentElement class="content" data-testid="docs-content" style="width: 260px">
							<a href="#docs" data-testid="docs-link">Docs</a>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup" style="display: block">
				<div brnNavigationMenuArrow data-testid="arrow"></div>
				<brn-navigation-menu-viewport style="position: relative" />
			</div>
		</nav>
	`,
})
class TransitionHost {
	public readonly value = signal<unknown>(undefined);
	public readonly marked = signal(true);
	public readonly delay = signal(HOVER_NEVER_OPENS);
	public readonly defaultValue = signal<unknown>(null);
	public readonly kept = signal(false);
}

function addStyle(text: string): void {
	const style = document.head.appendChild(document.createElement('style'));
	style.dataset['testStyle'] = '';
	style.textContent = text;
}

const REPLACEMENT_MS = 300;
const SLOW_MS = 60_000;
const ENTERED_MS = 1000;

const slowContent = `.content { transition: opacity ${SLOW_MS}ms linear !important } .content[data-starting-style], .content[data-ending-style] { opacity: 0 }`;

function transitionOf(element: Element): Animation {
	const [animation] = element.getAnimations();
	if (animation === undefined) throw new Error('no transition runs on the element');
	return animation;
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function pressWithoutHover(element: HTMLElement): void {
	const mouse = { bubbles: true, cancelable: true, composed: true, detail: 1 };
	const pointer = { ...mouse, pointerId: 1, pointerType: 'mouse', isPrimary: true };
	element.dispatchEvent(new PointerEvent('pointerdown', pointer));
	element.dispatchEvent(new MouseEvent('mousedown', mouse));
	element.dispatchEvent(new PointerEvent('pointerup', pointer));
	element.dispatchEvent(new MouseEvent('mouseup', mouse));
	element.dispatchEvent(new PointerEvent('click', pointer));
}

function nextFrame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

describe('BrnNavigationMenu content transitions', () => {
	let fixture: ComponentFixture<TransitionHost>;
	let host: TransitionHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TransitionHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		for (const style of document.head.querySelectorAll('style[data-test-style]')) style.remove();
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function openProducts(): Promise<void> {
		await userEvent.click(get('products'));
		await settle(fixture, 50);
		expect(get('products-content').hasAttribute('data-starting-style')).toBe(false);
	}

	it('keeps the previous content mounted and ending until its transition ends, then removes it [navsrc-1, navsrc-4]', async () => {
		addStyle(fadingContent);
		await openProducts();
		await settle(fixture, 450);
		expect(getComputedStyle(get('products-content')).opacity).toBe('1');
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		const leaving = get('products-content');
		expect(leaving.hasAttribute('data-ending-style')).toBe(true);
		expect(leaving.style.position).toBe('absolute');
		expect(leaving.style.top).toBe('0px');
		expect(leaving.style.left).toBe('0px');
		expect(leaving.hasAttribute('inert')).toBe(true);
		await settle(fixture, 150);
		expect(find('products-content')).toBe(leaving);
		expect(Number(getComputedStyle(leaving).opacity)).toBeLessThan(1);
		expect(Number(getComputedStyle(leaving).opacity)).toBeGreaterThan(0);
		await settle(fixture, 400);
		expect(find('products-content')).toBeNull();
		expect(get('docs-content').hasAttribute('data-ending-style')).toBe(false);
	});

	it('waits for the animation that replaces a cancelled leave before it removes the content [navsrc-1]', async () => {
		addStyle(fadingContent);
		await openProducts();
		await settle(fixture, 450);
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		const leaving = get('products-content');
		await nextFrame();
		await nextFrame();
		const replacement = leaving.animate([{ opacity: 0.5 }, { opacity: 0 }], { duration: REPLACEMENT_MS });
		for (const animation of leaving.getAnimations()) if (animation !== replacement) animation.cancel();
		await settle(fixture, REPLACEMENT_MS / 2);
		expect(find('products-content'), 'kept while the replacement runs').toBe(leaving);
		await replacement.finished;
		await settle(fixture, 50);
		expect(find('products-content')).toBeNull();
	});

	it('keeps a content switched away from during its enter transition until the shortened reverse ends [navsrc-1]', async () => {
		addStyle(slowContent);
		await userEvent.click(get('products'));
		await settle(fixture);
		const leaving = get('products-content');
		transitionOf(leaving).currentTime = ENTERED_MS;
		const entered = Number(getComputedStyle(leaving).opacity);
		expect(entered).toBeGreaterThan(0);
		expect(entered).toBeLessThan(1);
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		expect(leaving.hasAttribute('data-ending-style')).toBe(true);
		const reverse = transitionOf(leaving);
		expect(reverse.effect?.getComputedTiming().duration).toBeLessThan(SLOW_MS / 2);
		await nextFrame();
		fixture.detectChanges();
		expect(find('products-content'), 'not removed in the frame of the switch').toBe(leaving);
		await nextFrame();
		fixture.detectChanges();
		expect(find('products-content')).toBe(leaving);
		expect(reverse.playState).toBe('running');
		await reverse.finished;
		await settle(fixture);
		expect(find('products-content'), 'removed when the shortened reverse ends').toBeNull();
	});

	it('mounts a content that is open on the first render without data-starting-style [navsrc-10]', async () => {
		addStyle(fadingContent);
		fixture.destroy();
		fixture = TestBed.createComponent(TransitionHost);
		host = fixture.componentInstance;
		host.defaultValue.set('products');
		const starting: boolean[] = [];
		const observer = new MutationObserver(() => {
			const content = find('products-content');
			if (content !== null) starting.push(content.hasAttribute('data-starting-style'));
		});
		observer.observe(document.body, { attributes: true, childList: true, subtree: true });
		fixture.detectChanges();
		fixture.detectChanges();
		const content = get('products-content');
		starting.push(content.hasAttribute('data-starting-style'));
		await settle(fixture);
		observer.disconnect();
		expect(content.hasAttribute('data-open')).toBe(true);
		expect(starting.filter(Boolean)).toEqual([]);
		host.value.set(null);
		await settle(fixture, 450);
		host.value.set('products');
		fixture.detectChanges();
		expect(get('products-content').hasAttribute('data-starting-style'), 'a later open still starts').toBe(true);
	});

	it('makes a leaving content inert again once focus that was inside it went away with the node [navsrc-4]', async () => {
		addStyle(fadingContent);
		host.value.set('products');
		await settle(fixture, 450);
		get('products-link').focus();
		host.value.set('docs');
		await settle(fixture, 450);
		expect(find('products-content')).toBeNull();
		host.value.set('products');
		await settle(fixture, 450);
		host.value.set('docs');
		fixture.detectChanges();
		expect(get('products-content').hasAttribute('data-ending-style')).toBe(true);
		expect(get('products-content').hasAttribute('inert')).toBe(true);
	});

	it('turns off the popup and arrow transitions while a kept popup starts to open [nav-45, navsrc-9]', async () => {
		host.kept.set(true);
		await settle(fixture);
		get('products').click();
		fixture.detectChanges();
		expect(get('popup').style.transition).toBe('none');
		expect(get('arrow').style.transition).toBe('none');
		await settle(fixture);
		expect(get('popup').style.transition).not.toBe('none');
		expect(get('arrow').style.transition).not.toBe('none');
	});

	it('gives the new content data-starting-style for its first frame only [navsrc-2]', async () => {
		addStyle(fadingContent);
		await openProducts();
		get('docs').click();
		fixture.detectChanges();
		expect(get('docs-content').hasAttribute('data-starting-style')).toBe(true);
		await nextFrame();
		await nextFrame();
		fixture.detectChanges();
		expect(get('docs-content').hasAttribute('data-starting-style')).toBe(false);
		await settle(fixture, 100);
		expect(Number(getComputedStyle(get('docs-content')).opacity)).toBeLessThan(1);
	});

	it('puts the activation direction on each content, the leaving one too [navsrc-3, nav-30]', async () => {
		addStyle(fadingContent);
		await openProducts();
		expect(get('products-content').hasAttribute('data-activation-direction')).toBe(false);
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		expect(get('docs-content').getAttribute('data-activation-direction')).toBe('right');
		expect(get('products-content').getAttribute('data-activation-direction')).toBe('right');
		await settle(fixture, 500);
		await userEvent.click(get('products'));
		fixture.detectChanges();
		expect(get('products-content').getAttribute('data-activation-direction')).toBe('left');
		expect(get('docs-content').getAttribute('data-activation-direction')).toBe('left');
	});

	it('marks the content ending, without an activation direction, when the value input closes it after a switch [nav-53]', async () => {
		addStyle(fadingContent);
		host.value.set('products');
		await settle(fixture);
		host.value.set('docs');
		await settle(fixture, 500);
		expect(get('docs-content').getAttribute('data-activation-direction')).toBe('right');
		host.value.set(null);
		fixture.detectChanges();
		expect(get('docs-content').hasAttribute('data-ending-style')).toBe(true);
		expect(get('docs-content').hasAttribute('data-activation-direction')).toBe(false);
	});

	it('a content whose exit the closing popup cut short enters again with data-starting-style [navsrc-5]', async () => {
		addStyle(fadingContent);
		await openProducts();
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		expect(get('products-content').hasAttribute('data-ending-style')).toBe(true);
		host.value.set(null);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		get('products').click();
		fixture.detectChanges();
		expect(get('products-content').hasAttribute('data-ending-style')).toBe(false);
		expect(get('products-content').hasAttribute('data-starting-style')).toBe(true);
	});

	it('a content shown again before its exit ends stays mounted, ending for one more frame, then shown [navsrc-6]', async () => {
		addStyle(slowContent);
		await openProducts();
		const products = get('products-content');
		transitionOf(products).finish();
		expect(getComputedStyle(products).opacity).toBe('1');
		await userEvent.click(get('docs'));
		await settle(fixture, 100);
		transitionOf(get('docs-content')).currentTime = SLOW_MS / 2;
		expect(products.hasAttribute('data-ending-style')).toBe(true);
		get('products').click();
		fixture.detectChanges();
		expect(get('products-content')).toBe(products);
		expect(products.hasAttribute('data-ending-style')).toBe(true);
		expect(products.hasAttribute('data-starting-style')).toBe(false);
		expect(products.style.position).toBe('');
		expect(products.hasAttribute('inert')).toBe(false);
		await nextFrame();
		await nextFrame();
		fixture.detectChanges();
		expect(products.hasAttribute('data-ending-style')).toBe(false);
		expect(products.hasAttribute('data-starting-style')).toBe(false);
		expect(get('docs-content').hasAttribute('data-ending-style')).toBe(true);
	});

	it('keeps a leaving content focusable while focus is inside it [navsrc-4]', async () => {
		addStyle(fadingContent);
		host.value.set('products');
		await settle(fixture);
		get('products-link').focus();
		host.value.set('docs');
		fixture.detectChanges();
		const leaving = get('products-content');
		expect(leaving.hasAttribute('data-ending-style')).toBe(true);
		expect(leaving.hasAttribute('inert')).toBe(false);
		expect(document.activeElement).toBe(get('products-link'));
		get('docs-link').focus();
		fixture.detectChanges();
		expect(leaving.hasAttribute('inert')).toBe(true);
	});

	it('marks the content of the open item data-open and every other content data-closed [navsrc-7]', async () => {
		addStyle(fadingContent);
		await openProducts();
		expect(get('products-content').hasAttribute('data-open')).toBe(true);
		expect(get('products-content').hasAttribute('data-closed')).toBe(false);
		await userEvent.click(get('docs'));
		fixture.detectChanges();
		expect(get('docs-content').hasAttribute('data-open')).toBe(true);
		expect(get('products-content').hasAttribute('data-open')).toBe(false);
		expect(get('products-content').hasAttribute('data-closed')).toBe(true);
	});

	it('removes a content at once when its element is not marked as the content', async () => {
		host.marked.set(false);
		addStyle(fadingContent);
		await openProducts();
		await userEvent.click(get('docs'));
		await settle(fixture);
		expect(find('products-content')).toBeNull();
	});

	describe('data-instant', () => {
		it('is set on a popup that mounts open until a 0ms timeout [nav-116]', async () => {
			host.value.set('products');
			fixture.detectChanges();
			expect(get('popup').getAttribute('data-instant')).toBe('');
			await wait(0);
			fixture.detectChanges();
			expect(get('popup').hasAttribute('data-instant')).toBe(false);
		});

		it('is set while the window resizes and cleared once it has not resized for a while [nav-107]', async () => {
			await openProducts();
			await settle(fixture);
			expect(get('popup').hasAttribute('data-instant')).toBe(false);
			window.dispatchEvent(new Event('resize'));
			fixture.detectChanges();
			expect(get('popup').getAttribute('data-instant')).toBe('');
			await wait(50);
			window.dispatchEvent(new Event('resize'));
			await wait(60);
			fixture.detectChanges();
			expect(get('popup').getAttribute('data-instant'), 'the first resize no longer ends it').toBe('');
			await wait(100);
			await settle(fixture);
			expect(get('popup').hasAttribute('data-instant')).toBe(false);
		});

		it('is not set by a trigger switch, a click, focus or a dismissal [navsrc-8]', async () => {
			host.delay.set(HOVER_DELAY);
			const seen: boolean[] = [];
			const watch = (): void => {
				const popup = find('popup');
				if (popup !== null) seen.push(popup.hasAttribute('data-instant'));
			};
			await openProducts();
			await settle(fixture);
			const popup = get('popup');
			const observer = new MutationObserver(watch);
			observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-instant'] });
			await userEvent.hover(get('docs'));
			await settle(fixture, 120);
			watch();
			expect(find('docs-content'), 'the hover switched').not.toBeNull();
			pressWithoutHover(get('products'));
			await settle(fixture);
			watch();
			expect(find('products-content'), 'the click switched').not.toBeNull();
			expect(find('popup'), 'the click switched and did not close').toBe(popup);
			get('docs').focus();
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			watch();
			expect(find('popup'), 'the key switched and did not close').toBe(popup);
			await userEvent.keyboard('{Escape}');
			fixture.detectChanges();
			watch();
			observer.disconnect();
			expect(seen.length).toBeGreaterThan(0);
			expect(seen.filter(Boolean)).toEqual([]);
		});
	});
});
