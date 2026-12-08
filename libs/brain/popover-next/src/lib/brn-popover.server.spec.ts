import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnPopoverImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal id="popup">
				Rendered on the server
				<div brnPopoverViewport id="viewport"><span *brnPopoverViewportContent>Viewport content</span></div>
			</div>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger id="closed-trigger">Closed</button>
			<div brnPopoverContent *brnPopoverPortal>Not rendered</div>
		</div>
	`,
})
class ServerApp {}

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>', url: '/' },
	);
}

describe('BrnPopover on the server', () => {
	it('renders defaultOpen content at the end of the body, and nothing for a closed popover [ng-21]', async () => {
		const html = await render();
		expect(html).toContain('Rendered on the server');
		expect(html).not.toContain('Not rendered');
		expect(html).toMatch(
			/<\/brn-test-server-app><brn-popover-positioner[^>]*data-brn-popover-positioner[^>]*><div role="dialog"[^>]*id="popup"[^>]*data-open=""/,
		);
	});

	it('renders the viewport content inside the viewport element, where the client creates it too', async () => {
		const html = await render();
		const viewport = html.slice(html.indexOf('id="viewport"'));
		expect(viewport.slice(0, viewport.indexOf('</div></div>'))).toMatch(
			/^id="viewport"[^>]*><brn-popover-viewport-frames[^>]*><!--container--><div data-current[^>]*><span>Viewport content<\/span>/,
		);
	});

	it('renders in Node, where window and document globals do not exist [ng-24]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		expect(typeof globalThis.document).toBe('undefined');
		const html = await render();
		expect(html).toContain('id="closed-trigger"');
	});
});
