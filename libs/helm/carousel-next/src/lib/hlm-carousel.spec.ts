import { provideBrnTextDirection } from '@spartan-ng/brain/core';
import { vi } from 'vitest';
import { first, renderCarousel, slideInView, slot } from './hlm-carousel-testing.test';

describe('HlmCarousel (carousel-next)', () => {
	it('should have correct aria attributes on the root element [old-car-3] [car-1]', async () => {
		const { root } = await renderCarousel();
		expect(root.tagName).toBe('HLM-CAROUSEL');
		expect(root).toHaveAttribute('role', 'region');
		expect(root).toHaveAttribute('aria-roledescription', 'carousel');
	});

	it('should have correct aria attributes on the item elements [old-car-4] [car-2]', async () => {
		await renderCarousel();
		const items = slot('carousel-item');
		expect(items).toHaveLength(3);
		for (const item of items) {
			expect(item).toHaveAttribute('role', 'group');
			expect(item).toHaveAttribute('aria-roledescription', 'slide');
		}
	});

	it('gives every part its shadcn data-slot and classes [car-12]', async () => {
		const { root } = await renderCarousel();
		expect(root).toHaveAttribute('data-slot', 'carousel');
		expect(root).toHaveClass('relative');
		expect(root.firstElementChild).toHaveClass('overflow-hidden');
		const content = first(slot('carousel-content'));
		expect(content.parentElement).toBe(root.firstElementChild);
		expect(content).toHaveClass('flex', '-ml-4');
		expect(first(slot('carousel-item'))).toHaveClass('min-w-0', 'shrink-0', 'grow-0', 'basis-full', 'pl-4');
		const previous = first(slot('carousel-previous'));
		const next = first(slot('carousel-next'));
		expect(previous).toHaveClass(
			'spartan-carousel-previous',
			'absolute',
			'touch-manipulation',
			'inset-y-0',
			'-left-12',
			'my-auto',
			'spartan-button-variant-outline',
			'spartan-button-size-icon-sm',
		);
		expect(next).toHaveClass(
			'spartan-carousel-next',
			'absolute',
			'touch-manipulation',
			'inset-y-0',
			'-right-12',
			'my-auto',
			'spartan-button-variant-outline',
			'spartan-button-size-icon-sm',
		);
		expect(previous.querySelector('ng-icon')).toHaveClass('spartan-rtl-flip');
	});

	it('defaults embla direction to ltr [old-car-1] [car-3]', async () => {
		const { api } = await renderCarousel();
		expect(api().internalEngine().options.direction).toBe('ltr');
	});

	it('follows the ambient layout direction (rtl) so the carousel scrolls right-to-left [old-car-2] [car-3]', async () => {
		const { api } = await renderCarousel((host) => host.dir.set('rtl'));
		expect(api().internalEngine().options.direction).toBe('rtl');

		api().scrollNext(true);
		await vi.waitFor(() => expect(slideInView('x', 'rtl')).toBe(2));
	});

	it('follows a provided text direction over the measured one [old-car-2] [car-3]', async () => {
		const { api } = await renderCarousel(undefined, [provideBrnTextDirection('rtl')]);
		expect(api().internalEngine().options.direction).toBe('rtl');
	});

	it('lets opts.direction win over the layout direction [car-3] [car-8]', async () => {
		const { api } = await renderCarousel((host) => {
			host.dir.set('rtl');
			host.opts.set({ direction: 'ltr' });
		});
		expect(api().internalEngine().options.direction).toBe('ltr');
	});

	it('hands opts to Embla and sets the axis from the orientation over opts.axis [car-8]', async () => {
		const { api, carousel } = await renderCarousel((host) => host.opts.set({ loop: true, axis: 'y' }));
		expect(api().internalEngine().options.loop).toBe(true);
		expect(api().internalEngine().options.axis).toBe('x');
		expect(carousel.canScrollPrev()).toBe(true);
	});

	it('hands the Embla API out once, through setApi and api() [car-10]', async () => {
		const { host, carousel } = await renderCarousel();
		expect(host.received).toHaveLength(1);
		expect(first(host.received)).toBe(carousel.api());
		expect(typeof first(host.received).scrollNext).toBe('function');
	});

	it('re-initialises Embla when opts change [car-9]', async () => {
		const { host, carousel, api, fixture } = await renderCarousel();
		const started = api();
		expect(carousel.canScrollPrev()).toBe(false);

		host.opts.set({ loop: true });
		await fixture.whenStable();

		expect(api()).toBe(started);
		expect(api().internalEngine().options.loop).toBe(true);
		await vi.waitFor(() => expect(carousel.canScrollPrev()).toBe(true));
		expect(host.received).toHaveLength(1);
	});

	it('re-initialises Embla with plugins given after it started [car-9]', async () => {
		const { host, fixture, api } = await renderCarousel();
		const init = vi.fn();
		host.plugins.set([{ name: 'probe', options: {}, init, destroy: vi.fn() }]);
		await fixture.whenStable();
		expect(init).toHaveBeenCalledTimes(1);
		expect(init.mock.calls[0]?.[0]).toBe(api());
	});

	it('reads the slide count again when slides are added [car-7] [car-9]', async () => {
		const { host, carousel } = await renderCarousel();
		expect(carousel.slideCount()).toBe(3);
		host.slides.set([1, 2, 3, 4]);
		await vi.waitFor(() => expect(carousel.slideCount()).toBe(4));
	});

	it('destroys Embla with the carousel', async () => {
		const { fixture, api } = await renderCarousel();
		const instance = api();
		const destroyed = vi.fn();
		instance.on('destroy', destroyed);
		fixture.destroy();
		expect(destroyed).toHaveBeenCalledTimes(1);
	});
});
