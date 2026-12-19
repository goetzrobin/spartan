import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnScrollAreaImports } from '../index';
import { createHost } from './brn-scroll-area-host.test';
import { byTestId, settle, waitFor } from './brn-scroll-area-testing.test';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea><div brnScrollAreaContent></div></div>
	`,
})
class ContentOutsideViewport {}

describe('BrnScrollAreaContent', () => {
	it('throws a descriptive error when rendered outside BrnScrollAreaViewport [sa-2]', () => {
		expect(() => TestBed.createComponent(ContentOutsideViewport).detectChanges()).toThrow(
			'BrnScrollAreaContent must be placed inside a brn-scroll-area-viewport element. ' +
				'It tells the viewport to measure again when the content changes size. ' +
				'Fix: wrap it in `<brn-scroll-area-viewport>` or an element with `brnScrollAreaViewport`.',
		);
	});

	it('renders the overflow CSS variable reset that WebKit applies to the content [sa-3]', async () => {
		const { fixture } = createHost((h) => {
			h.width.set(null);
			h.height.set(null);
			h.content.set('wrapped');
		});
		await settle(fixture);
		const styles = Array.from(document.querySelectorAll('style'), (element) => element.textContent).join('');
		expect(byTestId('content')).toHaveClass('brn-scroll-area-content');
		expect(styles).toContain(
			'@supports (-webkit-backdrop-filter:none){@layer{.brn-scroll-area-content{' +
				'--scroll-area-overflow-x-start:initial;--scroll-area-overflow-x-end:initial;' +
				'--scroll-area-overflow-y-start:initial;--scroll-area-overflow-y-end:initial}}}',
		);
	});

	it('recomputes overflow when observed content resizes [sa-9]', async () => {
		const { fixture, host } = createHost((h) => {
			h.width.set(100);
			h.height.set(100);
			h.content.set('wrapped');
			h.contentWidth.set(0);
			h.contentHeight.set(0);
			h.contentStyle.set('height: 50px');
		});
		await settle(fixture);
		const root = byTestId('root');
		await waitFor(fixture, () => expect(root).not.toHaveAttribute('data-has-overflow-y'));
		host.contentStyle.set('height: 1000px');
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-y'));
	});
});
