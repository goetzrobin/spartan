import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnMessageScrollerImports } from '../../index';

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-message-scroller-hydration-app></brn-message-scroller-hydration-app></body></html>';

@Component({
	selector: 'brn-message-scroller-hydration-app',
	imports: [BrnMessageScrollerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider>
			<div brnMessageScroller id="end-root">
				<div brnMessageScrollerViewport id="end-viewport" style="height: 100px; overflow: auto">
					<div brnMessageScrollerContent>
						<div brnMessageScrollerItem messageId="message-1" style="height: 80px">One</div>
						<div brnMessageScrollerItem messageId="message-2" style="height: 80px">Two</div>
					</div>
				</div>
			</div>
		</div>
		<div brnMessageScrollerProvider defaultScrollPosition="last-anchor">
			<div brnMessageScroller id="last-root">
				<div brnMessageScrollerViewport id="last-viewport" style="height: 100px; overflow: auto">
					<div brnMessageScrollerContent>
						<div brnMessageScrollerItem messageId="message-1" scrollAnchor style="height: 80px">One</div>
					</div>
				</div>
			</div>
		</div>
		<div brnMessageScrollerProvider defaultScrollPosition="start">
			<div brnMessageScroller id="start-root">
				<div brnMessageScrollerViewport id="start-viewport" style="height: 100px; overflow: auto">
					<div brnMessageScrollerContent>
						<div brnMessageScrollerItem messageId="message-1" style="height: 80px">One</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
export class BrnMessageScrollerHydrationApp {}
