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
	it('renders no popup on the server, as the Base UI portal does, and marks the defaultOpen trigger open [ng-23]', async () => {
		const html = await render();
		expect(html).toMatch(/<button [^>]*id="trigger"[^>]*aria-expanded="true"/);
		expect(html).not.toContain('Rendered on the server');
		expect(html).not.toContain('Viewport content');
		expect(html).not.toContain('Not rendered');
		expect(html).not.toContain('data-brn-popover-positioner');
	});

	it('renders in Node, where window and document globals do not exist [ng-24]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		expect(typeof globalThis.document).toBe('undefined');
		const html = await render();
		expect(html).toContain('id="closed-trigger"');
	});
});
