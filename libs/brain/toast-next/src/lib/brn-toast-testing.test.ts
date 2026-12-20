import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import { vi } from 'vitest';
import { BrnToastImports } from '../index';
import type { BrnToastManager } from './brn-toast-manager';
import { BrnToastProvider } from './brn-toast-provider';

@Component({
	selector: 'brn-toast-test-list',
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (toast of provider().toasts(); track toast.id) {
			<div
				brnToastRoot
				[toast]="toast"
				[swipeDirection]="swipeDirection()"
				data-testid="root"
				style="display: block; width: 300px; height: 80px"
			>
				<div brnToastContent data-testid="content">
					@if (toast.content.title !== null) {
						<h2 brnToastTitle data-testid="title">{{ toast.content.title }}</h2>
					}
					@if (toast.content.description !== null) {
						<p brnToastDescription data-testid="description">{{ toast.content.description }}</p>
					}
					<button brnToastClose aria-label="close-press">x</button>
					<button brnToastAction data-testid="action">action</button>
				</div>
			</div>
		}
	`,
})
export class ToastTestList {
	public readonly provider = input.required<BrnToastProvider>();
	public readonly swipeDirection = input<BrnActivationDirection | readonly BrnActivationDirection[]>(['down', 'right']);
}

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">outside</button>
		<div
			brnToastProvider
			#provider="brnToastProvider"
			[timeout]="timeout()"
			[limit]="limit()"
			[toastManager]="manager()"
		>
			<span brnToastFocusGuard data-testid="outer-guard"></span>
			<div brnToastViewport data-testid="viewport" style="position: fixed; top: 0; left: 0; width: 320px">
				<span brnToastFocusGuard data-testid="leading-guard"></span>
				<brn-toast-test-list [provider]="provider" [swipeDirection]="swipeDirection()" />
				<span brnToastFocusGuard data-testid="trailing-guard"></span>
			</div>
			<brn-toast-announcer />
		</div>
	`,
})
export class ToastTestHost {
	public readonly timeout = signal(5000);
	public readonly limit = signal(3);
	public readonly manager = signal<BrnToastManager | null>(null);
	public readonly swipeDirection = signal<BrnActivationDirection | readonly BrnActivationDirection[]>([
		'down',
		'right',
	]);
}

export interface ToastTest {
	readonly fixture: ComponentFixture<ToastTestHost>;
	readonly provider: BrnToastProvider;
	byTestId(id: string): HTMLElement | null;
	allByTestId(id: string): HTMLElement[];
	tick(ms: number): Promise<void>;
	settle(): Promise<void>;
}

export function useToastClock(): void {
	vi.useFakeTimers({
		toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
	});
}

export async function renderToastHost(setup: (host: ToastTestHost) => void = () => undefined): Promise<ToastTest> {
	const fixture = TestBed.createComponent(ToastTestHost);
	setup(fixture.componentInstance);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('toast test host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const root = fixture.nativeElement as HTMLElement;
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	return {
		fixture,
		provider,
		byTestId: (id) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`),
		allByTestId: (id) => [...root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)],
		tick: async (ms) => {
			await vi.advanceTimersByTimeAsync(ms);
			await settle();
		},
		settle,
	};
}
