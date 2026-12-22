import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	inject,
	input,
	signal,
	type OnInit,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';

@Directive({ selector: '[brnTestFocusOnInit]' })
class FocusOnInit implements OnInit {
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly brnTestFocusOnInit = input(false);

	ngOnInit(): void {
		if (this.brnTestFocusOnInit()) this._element.focus();
	}
}

@Component({
	imports: [BrnDrawerImports, FocusOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[open]="open()"
			(openChangeDetails)="changed($event)"
			[modal]="modal()"
			[initialFocus]="initialFocus()"
			[keepMounted]="keepMounted()"
		>
			@if (provider()) {
				<ng-container brnDrawerVirtualKeyboardProvider>
					<div brnDrawerViewport *brnDrawerPortal data-testid="viewport">
						<div brnDrawerBackdrop data-testid="backdrop"></div>
						<div brnDrawerPopup data-testid="popup" [style]="popupStyle()">
							<div brnDrawerContent data-testid="scroll" [style]="scrollStyle()">
								<div style="height: 900px"></div>
								<input data-testid="input" type="text" [brnTestFocusOnInit]="autofocusInput()" />
							</div>
						</div>
					</div>
				</ng-container>
			} @else {
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport">
					<div brnDrawerPopup data-testid="popup" [style]="popupStyle()">
						<div brnDrawerContent data-testid="scroll" [style]="scrollStyle()">
							<div style="height: 900px"></div>
							<input data-testid="input" type="text" [brnTestFocusOnInit]="autofocusInput()" />
						</div>
					</div>
				</div>
			}
		</div>
	`,
})
export class KeyboardHost {
	public readonly autofocusInput = signal(false);
	public readonly open = signal(true);
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly provider = signal(true);
	public readonly scrollStyle = signal('height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px');
	public readonly popupStyle = signal('');
	public readonly initialFocus = signal<boolean | (() => HTMLElement | null)>(true);
	public readonly keepMounted = signal(false);
	public readonly changes: BrnDrawerChangeDetails[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<ng-container brnDrawerVirtualKeyboardProvider>
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport">
					<div brnDrawerPopup data-testid="parent-popup">
						<input data-testid="input" type="text" />
						<div brnDrawer [open]="true" [modal]="false">
							<div brnDrawerViewport *brnDrawerPortal data-testid="nested-viewport">
								<div brnDrawerPopup><button type="button">Nested action</button></div>
							</div>
						</div>
					</div>
				</div>
			</ng-container>
		</div>
	`,
})
export class NestedKeyboardHost {}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<ng-container brnDrawerVirtualKeyboardProvider>
				<ng-template brnDrawerPortal [brnDrawerPortalContainer]="container">
					<div brnDrawerViewport data-testid="viewport">
						<div brnDrawerPopup>
							<input data-testid="input" type="text" />
							<button data-testid="button" type="button">Action</button>
						</div>
					</div>
				</ng-template>
			</ng-container>
		</div>
	`,
})
export class ShadowKeyboardHost {
	public container: ShadowRoot = document.createElement('div').attachShadow({ mode: 'open' });
}

export async function renderNestedKeyboard() {
	const fixture = TestBed.createComponent(NestedKeyboardHost);
	await settle(fixture);
	return fixture;
}

export async function renderShadowKeyboard(container: ShadowRoot) {
	const fixture = TestBed.createComponent(ShadowKeyboardHost);
	fixture.componentInstance.container = container;
	await settle(fixture);
	return fixture;
}

export function tapTouches(target: Element, start: { x: number; y: number }, end = start): TouchEvent {
	touchAt(target, 'touchstart', start.x, start.y);
	return touchAt(target, 'touchend', end.x, end.y);
}

export async function renderKeyboard(setup: (host: KeyboardHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(KeyboardHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export function fillContent(html: string): HTMLElement {
	const scroll = need('scroll');
	scroll.innerHTML = html;
	return scroll;
}

export function keyboardAt(height: number, innerHeight = 800): MockVisualViewport {
	keyboardRestores.push(mockWindowInnerHeight(innerHeight));
	const visualViewport = mockVisualViewport(height);
	keyboardRestores.push(() => visualViewport.restore());
	return visualViewport;
}

export function inset(): string {
	return need('viewport').style.getPropertyValue('--drawer-keyboard-inset');
}

export interface MockVisualViewport {
	restore(): void;
	resize(height: number): void;
	setScale(scale: number): void;
	scroll(offsetTop: number, height?: number): void;
}

export function mockVisualViewport(height: number): MockVisualViewport {
	const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
	const target = new EventTarget();
	const viewport = { height, offsetTop: 0, scale: 1 };
	const fake = {
		get height() {
			return viewport.height;
		},
		get offsetTop() {
			return viewport.offsetTop;
		},
		get scale() {
			return viewport.scale;
		},
		addEventListener: target.addEventListener.bind(target),
		removeEventListener: target.removeEventListener.bind(target),
	};
	Object.defineProperty(window, 'visualViewport', { configurable: true, value: fake });
	const emit = (type: string) => target.dispatchEvent(new Event(type));
	return {
		restore() {
			if (original !== undefined) Object.defineProperty(window, 'visualViewport', original);
		},
		resize(next) {
			viewport.height = next;
			emit('resize');
		},
		setScale(next) {
			viewport.scale = next;
			emit('resize');
		},
		scroll(offsetTop, next) {
			viewport.offsetTop = offsetTop;
			if (next !== undefined) viewport.height = next;
			emit('scroll');
		},
	};
}

export function removeVisualViewport(): () => void {
	const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
	Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
	return () => {
		if (original !== undefined) Object.defineProperty(window, 'visualViewport', original);
	};
}

export function mockWindowInnerHeight(height: number): () => void {
	const original = Object.getOwnPropertyDescriptor(window, 'innerHeight');
	Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
	return () => {
		if (original !== undefined) Object.defineProperty(window, 'innerHeight', original);
	};
}

export function mockResizableInnerHeight(initial: number) {
	const original = Object.getOwnPropertyDescriptor(window, 'innerHeight');
	const size = { height: initial };
	Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => size.height });
	return {
		resize(next: number) {
			size.height = next;
			window.dispatchEvent(new Event('resize'));
		},
		restore() {
			if (original !== undefined) Object.defineProperty(window, 'innerHeight', original);
		},
	};
}

export function mockSmallViewportHeight(initial: number) {
	const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
	const size = { height: initial };
	const read = original?.get;
	Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
		configurable: true,
		get(this: HTMLElement) {
			return this.style.height === '100svh' ? size.height : (read?.call(this) ?? 0);
		},
	});
	return {
		set(next: number) {
			size.height = next;
		},
		restore() {
			if (original !== undefined) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', original);
		},
	};
}

export function mockAndroid(): () => void {
	const original = Object.getOwnPropertyDescriptor(navigator, 'userAgent');
	Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Linux; Android 14)' });
	return () => {
		if (original === undefined) Reflect.deleteProperty(navigator, 'userAgent');
		else Object.defineProperty(navigator, 'userAgent', original);
	};
}

export function fakeRect(element: Element, top: number, height: number, left = 0, width = 320): void {
	element.getBoundingClientRect = () => new DOMRect(left, top, width, height);
}

export function fakeRectFrom(element: Element, rect: () => DOMRect): void {
	element.getBoundingClientRect = rect;
}

export function fakeScrollSize(element: HTMLElement, clientHeight: number, scrollHeight: number): void {
	Object.defineProperties(element, {
		clientHeight: { configurable: true, value: clientHeight },
		scrollHeight: { configurable: true, value: scrollHeight },
	});
}

export function instantScroll(element: HTMLElement): ReturnType<typeof vi.fn> {
	const scrollTo = vi.fn((options?: ScrollToOptions | number) => {
		if (typeof options === 'object' && options.top !== undefined) element.scrollTop = options.top;
	});
	element.scrollTo = scrollTo as typeof element.scrollTo;
	return scrollTo;
}

export async function flushAnimationFrames(count: number): Promise<void> {
	for (let i = 0; i < count; i += 1) {
		await new Promise((resolve) => {
			requestAnimationFrame(resolve);
		});
	}
}

export function touchEvent(
	type: 'touchstart' | 'touchend' | 'touchmove' | 'touchcancel',
	changedTouches: Touch[],
	touches: Touch[],
): TouchEvent {
	return brnTouchEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		changedTouches,
		touches,
		targetTouches: touches,
	});
}

export function touchAt(
	target: Element,
	type: 'touchstart' | 'touchend' | 'touchmove' | 'touchcancel',
	x: number,
	y: number,
) {
	const touch = brnTouch({ identifier: 1, target, clientX: x, clientY: y });
	const ending = type === 'touchend' || type === 'touchcancel';
	const event = brnTouchEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		touches: ending ? [] : [touch],
		targetTouches: ending ? [] : [touch],
		changedTouches: [touch],
	});
	target.dispatchEvent(event);
	return event;
}

export const keyboardRestores: (() => void)[] = [];

export function restoreKeyboardMocks(): void {
	for (const restore of keyboardRestores.splice(0).reverse()) restore();
}
