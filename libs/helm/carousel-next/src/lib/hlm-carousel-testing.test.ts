import { type Provider, signal, type WritableSignal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { render } from '@testing-library/angular';
import { onTestFinished, vi } from 'vitest';
import {
	HlmCarousel,
	type HlmCarouselApi,
	HlmCarouselImports,
	type HlmCarouselOptions,
	type HlmCarouselPlugin,
} from '../index';

// Helm specs load no Tailwind, so the layout shadcn's classes give is written out here.
const LAYOUT = `
	.car-test { display: block; position: relative; width: 300px; }
	.car-test > div { overflow: hidden; }
	.car-test.car-vertical > div { height: 120px; }
	.car-test [data-slot='carousel-content'] { display: flex; }
	.car-test.car-vertical [data-slot='carousel-content'] { flex-direction: column; height: 120px; }
	.car-test [data-slot='carousel-item'] { flex: 0 0 100%; min-width: 0; min-height: 0; box-sizing: border-box; }
`;

// The buttons get their icon and label from their own template, so the host leaves them empty.
export const CAROUSEL_TEMPLATE = `
	<div [attr.dir]="dir()">
		<hlm-carousel
			class="car-test"
			[class.car-vertical]="orientation() === 'vertical'"
			[orientation]="orientation()"
			[opts]="opts()"
			[plugins]="plugins()"
			(setApi)="received.push($event)"
		>
			<div hlmCarouselContent>
				@for (slide of slides(); track slide) {
					<div hlmCarouselItem>{{ slide }}</div>
				}
			</div>
			<button hlmCarouselPrevious></button>
			<button hlmCarouselNext></button>
			<hlm-carousel-slide-display />
		</hlm-carousel>
	</div>
`;

export interface CarouselHost {
	readonly dir: WritableSignal<'ltr' | 'rtl' | null>;
	readonly orientation: WritableSignal<BrnOrientation>;
	readonly opts: WritableSignal<HlmCarouselOptions | undefined>;
	readonly plugins: WritableSignal<HlmCarouselPlugin[] | undefined>;
	readonly slides: WritableSignal<number[]>;
	readonly received: HlmCarouselApi[];
}

function carouselHost(): CarouselHost {
	return {
		dir: signal(null),
		orientation: signal('horizontal'),
		opts: signal(undefined),
		plugins: signal(undefined),
		slides: signal([1, 2, 3]),
		received: [],
	};
}

export interface CarouselView {
	readonly fixture: ComponentFixture<unknown>;
	readonly host: CarouselHost;
	readonly carousel: HlmCarousel;
	readonly root: HTMLElement;
	readonly api: () => HlmCarouselApi;
}

export async function renderCarousel(
	setup: (host: CarouselHost) => void = () => undefined,
	providers: Provider[] = [],
): Promise<CarouselView> {
	const style = document.createElement('style');
	style.textContent = LAYOUT;
	document.head.append(style);
	onTestFinished(() => style.remove());
	const host = carouselHost();
	setup(host);
	const { fixture } = await render(CAROUSEL_TEMPLATE, {
		imports: [...HlmCarouselImports],
		componentProperties: host,
		providers,
		autoDetectChanges: true,
	});
	await fixture.whenStable();
	const carousel = fixture.debugElement.query(By.directive(HlmCarousel)).injector.get(HlmCarousel);
	await vi.waitFor(() => expect(carousel.api()).not.toBeNull());
	await fixture.whenStable();
	const api = (): HlmCarouselApi => {
		const value = carousel.api();
		if (value === null)
			throw new Error('Embla has not started. The test read the API too early. Fix: await renderCarousel.');
		return value;
	};
	return { fixture, host, carousel, root: first(slot('carousel')), api };
}

export function first<T>(items: readonly T[]): T {
	const [item] = items;
	if (item === undefined)
		throw new Error('Nothing matched. The template lost a part. Fix: render it in CAROUSEL_TEMPLATE.');
	return item;
}

export function slot(name: string): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));
}

export function button(name: 'carousel-previous' | 'carousel-next'): HTMLButtonElement {
	const [element] = slot(name);
	if (!(element instanceof HTMLButtonElement)) {
		throw new Error(`No ${name} button. The host template lost it. Fix: render it in CarouselHost.`);
	}
	return element;
}

/** The slide whose leading edge sits at the viewport's leading edge, 1-based. */
export function slideInView(axis: 'x' | 'y' = 'x', direction: 'ltr' | 'rtl' = 'ltr'): number {
	const viewport = first(slot('carousel')).firstElementChild;
	if (viewport === null) throw new Error('No viewport. The root template changed. Fix: keep the viewport div first.');
	const box = viewport.getBoundingClientRect();
	const edge = (rect: DOMRect): number =>
		axis === 'y' ? rect.top - box.top : direction === 'rtl' ? box.right - rect.right : rect.left - box.left;
	const items = slot('carousel-item');
	return items.findIndex((item) => Math.abs(edge(item.getBoundingClientRect())) < 1) + 1;
}

export function press(target: HTMLElement, key: string): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
}
