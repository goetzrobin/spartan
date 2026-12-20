import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import type { BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import type { BrnToastAddOptions } from './brn-toast-options';
import { BrnToastProvider } from './brn-toast-provider';
import { useToastClock } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			type="button"
			#anchor
			data-testid="anchor"
			style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px"
		>
			anchor
		</button>
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastPositioner [toast]="toast" [side]="side()" [attr.data-testid]="toast.id">
						<div brnToastRoot [toast]="toast" [swipeDirection]="swipeDirection()" data-testid="root">
							@if (arrow()) {
								<div brnToastArrow data-testid="arrow"></div>
							}
							<h2 brnToastTitle>{{ toast.content.title }}</h2>
						</div>
					</div>
				}
			</div>
		</div>
	`,
})
class AnchoredHost {
	public readonly side = signal<BrnSideSetting | undefined>(undefined);
	public readonly arrow = signal(false);
	public readonly swipeDirection = signal<BrnActivationDirection | readonly BrnActivationDirection[]>([
		'down',
		'right',
	]);
}

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider>
			<div brnToastViewport><div brnToastArrow></div></div>
		</div>
	`,
})
class ArrowOutsidePositioner {}

interface Anchored {
	readonly fixture: ComponentFixture<AnchoredHost>;
	readonly provider: BrnToastProvider;
	readonly anchor: HTMLElement;
	byTestId(id: string): HTMLElement | null;
	add(options: (anchor: HTMLElement) => BrnToastAddOptions<unknown>): Promise<void>;
}

async function renderAnchored(setup: (host: AnchoredHost) => void = () => undefined): Promise<Anchored> {
	const fixture = TestBed.createComponent(AnchoredHost);
	setup(fixture.componentInstance);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('anchored toast host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const root = fixture.nativeElement as HTMLElement;
	const byTestId = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	const anchor = byTestId('anchor');
	if (anchor === null) throw new Error('anchored toast host: no anchor');
	return {
		fixture,
		provider,
		anchor,
		byTestId,
		add: async (options) => {
			provider.add(options(anchor));
			fixture.detectChanges();
			await fixture.whenStable();
		},
	};
}

function required(element: HTMLElement | null, name: string): HTMLElement {
	if (element === null) throw new Error(`no ${name}`);
	return element;
}

function pointer(target: Element, type: string, x: number, y: number): void {
	target.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true, cancelable: true }),
	);
}

describe('BrnToastPositioner', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('positions an anchored toast against its anchor element [toast-36]', async () => {
		const test = await renderAnchored();
		await test.add((anchor) => ({
			id: 'anchored',
			title: 'title',
			positionerProps: { anchor, side: 'bottom', sideOffset: 8 },
		}));
		const positioner = required(test.byTestId('anchored'), 'positioner');
		await vi.waitFor(() => expect(positioner).toHaveAttribute('data-side', 'bottom'));
		const anchorRect = test.anchor.getBoundingClientRect();
		await vi.waitFor(() => {
			expect(positioner.getBoundingClientRect().top).toBeCloseTo(anchorRect.bottom + 8, 0);
		});
	});

	it('falls back to the viewport when no anchor is provided [toast-37]', async () => {
		const test = await renderAnchored();
		await test.add(() => ({ id: 'unanchored', title: 'title' }));
		const positioner = required(test.byTestId('unanchored'), 'positioner');
		expect(positioner).toHaveAttribute('data-side', 'top');
		expect(positioner).toHaveAttribute('data-align', 'center');
		expect(positioner).toHaveTextContent('title');
	});

	it('lets positioner props override the ones carried on the toast [toast-38]', async () => {
		const test = await renderAnchored((host) => {
			host.side.set('left');
		});
		await test.add(() => ({ id: 'overridden', title: 'title', positionerProps: { side: 'bottom', align: 'end' } }));
		const positioner = required(test.byTestId('overridden'), 'positioner');
		expect(positioner).toHaveAttribute('data-side', 'left');
		expect(positioner).toHaveAttribute('data-align', 'end');
	});

	it('mirrors the resolved side of its positioner [toast-9]', async () => {
		const test = await renderAnchored((host) => {
			host.arrow.set(true);
		});
		await test.add((anchor) => ({ title: 'title', positionerProps: { anchor, side: 'bottom' } }));
		const arrow = required(test.byTestId('arrow'), 'arrow');
		await vi.waitFor(() => expect(arrow).toHaveAttribute('data-side', 'bottom'));
		expect(arrow).toHaveAttribute('aria-hidden', 'true');
	});

	it('throws a descriptive error when rendered outside <Toast.Positioner> [toast-10]', () => {
		expect(() => TestBed.createComponent(ArrowOutsidePositioner)).toThrow(
			'BrnToastArrow: it is not inside a toast positioner. ' +
				'The arrow reads its side and align from the nearest BrnToastPositioner. ' +
				'Fix: put the arrow inside an element with `brnToastPositioner`.',
		);
	});

	it('ignores swipe gestures when toast is anchored [toast-83]', async () => {
		useToastClock();
		const test = await renderAnchored((host) => {
			host.swipeDirection.set('up');
		});
		await test.add((anchor) => ({ title: 'title', timeout: 0, positionerProps: { anchor } }));
		const root = required(test.byTestId('root'), 'toast root');
		pointer(root, 'pointerdown', 100, 100);
		pointer(root, 'pointermove', 100, 99);
		pointer(root, 'pointermove', 100, 55);
		pointer(root, 'pointerup', 100, 55);
		await vi.advanceTimersByTimeAsync(20);
		test.fixture.detectChanges();
		await test.fixture.whenStable();
		expect(test.byTestId('root')).not.toBeNull();
	});
});
