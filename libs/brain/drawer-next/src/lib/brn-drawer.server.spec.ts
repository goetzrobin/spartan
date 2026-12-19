import {
	ChangeDetectionStrategy,
	Component,
	ErrorHandler,
	PendingTasks,
	inject,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnDrawerImports, type BrnDrawerSnapPoint } from '../index';

@Component({
	selector: 'brn-drawer-server-app',
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<output id="held">{{ held() }}</output>
		<div brnDrawerProvider>
			<div brnDrawerIndentBackground></div>
			<div brnDrawerIndent>
				<div brnDrawer [defaultOpen]="true" [snapPoints]="snapPoints" swipeDirection="down">
					<button brnDrawerTrigger id="open-trigger">Open drawer</button>
					<div brnDrawerSwipeArea id="open-area"></div>
					<div brnDrawerViewport *brnDrawerPortal>
						<div brnDrawerBackdrop></div>
						<div brnDrawerPopup id="open-popup">
							<h2 brnDrawerTitle>Open title</h2>
							<p brnDrawerDescription>Open description</p>
							<div brnDrawerContent>open drawer content</div>
							<button brnDrawerClose>Close</button>
							<div brnDrawer [defaultOpen]="true">
								<div brnDrawerViewport *brnDrawerPortal>
									<div brnDrawerPopup>nested drawer content</div>
								</div>
							</div>
						</div>
					</div>
				</div>
				<div brnDrawer swipeDirection="right">
					<button brnDrawerTrigger id="closed-trigger">Closed drawer</button>
					<div brnDrawerSwipeArea id="closed-area"></div>
					<div brnDrawerViewport *brnDrawerPortal>
						<div brnDrawerPopup>closed drawer content</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class App {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', 1];

	public readonly held = signal('rendering');

	constructor() {
		void inject(PendingTasks).run(
			() =>
				new Promise<void>((resolve) =>
					setTimeout(() => {
						this.held.set('held open');
						resolve();
					}, 50),
				),
		);
	}
}

class RecordingErrorHandler implements ErrorHandler {
	public static readonly errors: unknown[] = [];

	handleError(error: unknown): void {
		RecordingErrorHandler.errors.push(error);
	}
}

describe('BrnDrawer on the server', () => {
	it('renders an open and a closed drawer, holds the render open and reports no error', async () => {
		const logged = vi.spyOn(console, 'error');
		const html = await renderApplication(
			(context) =>
				bootstrapApplication(
					App,
					{
						providers: [
							provideServerRendering(),
							provideZonelessChangeDetection(),
							{ provide: ErrorHandler, useClass: RecordingErrorHandler },
						],
					},
					context,
				),
			{
				document: '<html><head></head><body><brn-drawer-server-app></brn-drawer-server-app></body></html>',
				url: '/',
			},
		);

		expect(html).toContain('<output id="held">held open</output>');
		expect(RecordingErrorHandler.errors).toEqual([]);
		expect(logged).not.toHaveBeenCalled();
		expect(html).toMatch(/<div[^>]*id="open-area"[^>]*data-open=""/);
		expect(html).toMatch(/<div[^>]*id="closed-area"[^>]*data-closed=""/);
		expect(html).toMatch(/<button[^>]*id="closed-trigger"[^>]*aria-expanded="false"/);
		expect(html).not.toContain('closed drawer content');
		logged.mockRestore();
	});
});
