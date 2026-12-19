import { vi } from 'vitest';
import { button, first, press, renderCarousel, slideInView, slot } from './hlm-carousel-testing.test';

describe('HlmCarousel navigation (carousel-next)', () => {
	it('scrolls to the next and previous slide with ArrowRight and ArrowLeft on the root [car-4]', async () => {
		const { root, carousel } = await renderCarousel();
		const item = first(slot('carousel-item'));

		const right = press(item, 'ArrowRight');
		expect(right.defaultPrevented).toBe(true);
		await vi.waitFor(() => expect(slideInView()).toBe(2));
		expect(carousel.currentSlide()).toBe(1);

		const left = press(root, 'ArrowLeft');
		expect(left.defaultPrevented).toBe(true);
		await vi.waitFor(() => expect(slideInView()).toBe(1));
		expect(carousel.currentSlide()).toBe(0);
	});

	it('leaves other keys alone [car-4]', async () => {
		const { root, carousel } = await renderCarousel();
		const down = press(root, 'ArrowDown');
		expect(down.defaultPrevented).toBe(false);
		expect(carousel.currentSlide()).toBe(0);
	});

	it('scrolls with the buttons and disables each at its end [car-5]', async () => {
		const { fixture } = await renderCarousel();
		const previous = button('carousel-previous');
		const next = button('carousel-next');
		expect(previous.disabled).toBe(true);
		expect(next.disabled).toBe(false);

		next.click();
		await vi.waitFor(() => expect(slideInView()).toBe(2));
		await fixture.whenStable();
		expect(previous.disabled).toBe(false);
		expect(next.disabled).toBe(false);

		next.click();
		await vi.waitFor(() => expect(slideInView()).toBe(3));
		await fixture.whenStable();
		expect(next.disabled).toBe(true);
		expect(previous.disabled).toBe(false);

		previous.click();
		await vi.waitFor(() => expect(slideInView()).toBe(2));
		await fixture.whenStable();
		expect(next.disabled).toBe(false);
	});

	it('keeps the buttons in step when two scrolls land in the same frame [car-5]', async () => {
		const { fixture } = await renderCarousel();
		const next = button('carousel-next');
		next.click();
		next.click();
		await vi.waitFor(() => expect(slideInView()).toBe(3));
		await fixture.whenStable();
		expect(next.disabled).toBe(true);
	});

	it('names the buttons Previous slide and Next slide [car-11]', async () => {
		await renderCarousel();
		expect(button('carousel-previous').textContent?.trim()).toBe('Previous slide');
		expect(button('carousel-next').textContent?.trim()).toBe('Next slide');
		expect(button('carousel-previous').querySelector('.sr-only')?.textContent).toBe('Previous slide');
		expect(button('carousel-next').getAttribute('type')).toBe('button');
	});

	it('scrolls on the y axis with the vertical classes when orientation is vertical [car-6]', async () => {
		const { api, fixture } = await renderCarousel((host) => host.orientation.set('vertical'));
		expect(api().internalEngine().options.axis).toBe('y');
		expect(first(slot('carousel-content'))).toHaveClass('flex', '-mt-4', 'flex-col');
		expect(first(slot('carousel-content'))).not.toHaveClass('-ml-4');
		expect(first(slot('carousel-item'))).toHaveClass('pt-4');
		expect(button('carousel-previous')).toHaveClass('-top-12', 'left-1/2', '-translate-x-1/2', 'rotate-90');
		expect(button('carousel-next')).toHaveClass('-bottom-12', 'left-1/2', '-translate-x-1/2', 'rotate-90');

		button('carousel-next').click();
		await vi.waitFor(() => expect(slideInView('y')).toBe(2));
		await fixture.whenStable();
		expect(button('carousel-previous').disabled).toBe(false);
	});

	it('switches the axis when orientation changes after Embla started [car-6] [car-9]', async () => {
		const { host, api, fixture } = await renderCarousel();
		host.orientation.set('vertical');
		await fixture.whenStable();
		expect(api().internalEngine().options.axis).toBe('y');
		button('carousel-next').click();
		await vi.waitFor(() => expect(slideInView('y')).toBe(2));
	});

	it('shows the current slide and the count [car-7]', async () => {
		const { fixture } = await renderCarousel();
		const display = first(slot('carousel-slide-display'));
		expect(display.querySelector('.sr-only')?.textContent).toBe('Slide 1 of 3 is displayed');
		expect(display.querySelector('[aria-hidden="true"]')?.textContent?.trim()).toBe('1 / 3');

		button('carousel-next').click();
		await vi.waitFor(() => expect(slideInView()).toBe(2));
		await fixture.whenStable();
		expect(display.querySelector('.sr-only')?.textContent).toBe('Slide 2 of 3 is displayed');
	});
});
