import { ChangeDetectionStrategy, Component, ErrorHandler } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { onTestFinished, vi } from 'vitest';
import { HlmCarouselImports } from '../index';

// The buttons get their icon and label from their own template, so the app leaves them empty.
const SERVER_TEMPLATE = `
		<hlm-carousel #carousel="hlmCarousel" (setApi)="_started = true">
			<div hlmCarouselContent>
				<div hlmCarouselItem>1</div>
				<div hlmCarouselItem>2</div>
			</div>
			<button hlmCarouselPrevious></button>
			<button hlmCarouselNext></button>
			<hlm-carousel-slide-display />
		</hlm-carousel>
		<output data-testid="api">{{ carousel.api() === null ? 'none' : 'started' }} {{ _started }}</output>
	`;

@Component({
	selector: 'hlm-test-server-app',
	imports: [HlmCarouselImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: SERVER_TEMPLATE,
})
class ServerApp {
	protected _started = false;
}

function renderApp(errors: unknown[]): Promise<string> {
	const handler: ErrorHandler = { handleError: (error: unknown) => errors.push(error) };
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), { provide: ErrorHandler, useValue: handler }] },
				context,
			),
		{ document: '<html><head></head><body><hlm-test-server-app></hlm-test-server-app></body></html>', url: '/' },
	);
}

function tag(html: string, slot: string): string {
	return new RegExp(`<[a-z-]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('HlmCarousel on the server (carousel-next)', () => {
	it('renders the parts without starting Embla or touching the live document [car-13]', async () => {
		const before = document.body.innerHTML;
		const errors: unknown[] = [];
		const logged = vi.spyOn(console, 'error');
		onTestFinished(() => logged.mockRestore());
		const html = await renderApp(errors);
		await new Promise<void>((resolve) => setTimeout(resolve));

		expect(errors).toEqual([]);
		expect(logged).not.toHaveBeenCalled();

		expect(document.body.innerHTML).toBe(before);
		expect(tag(html, 'carousel')).toContain('role="region"');
		expect(tag(html, 'carousel')).toContain('aria-roledescription="carousel"');
		expect(html.match(/data-slot="carousel-item"/g)).toHaveLength(2);
		expect(tag(html, 'carousel-previous')).toContain('disabled');
		expect(tag(html, 'carousel-next')).toContain('disabled');
		expect(html).toMatch(/<output[^>]*data-testid="api"[^>]*>none false<\/output>/);
		expect(html).toContain('Slide 1 of 0 is displayed');
	});
});
