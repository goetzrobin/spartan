import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmMessageScrollerImports as LegacyImports } from '@spartan-ng/helm/message-scroller';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { HlmMessageScrollerImports } from '../index';

const SLOTS = [
	'message-scroller',
	'message-scroller-viewport',
	'message-scroller-content',
	'message-scroller-item',
	'message-scroller-button',
] as const;

const TREE = `
	<div hlmMessageScrollerProvider autoScroll>
		<div hlmMessageScroller>
			<div hlmMessageScrollerViewport>
				<div hlmMessageScrollerContent>
					<div hlmMessageScrollerItem messageId="1" scrollAnchor>One</div>
				</div>
			</div>
			<button hlmMessageScrollerButton></button>
		</div>
	</div>
`;

@Component({
	selector: 'hlm-next-tree',
	imports: [HlmMessageScrollerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TREE,
})
class NextTree {}

@Component({
	selector: 'hlm-legacy-tree',
	imports: [LegacyImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TREE,
})
class LegacyTree {}

@Component({
	imports: [NextTree, LegacyTree],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-next-tree data-testid="next" />
		<hlm-legacy-tree data-testid="legacy" />
	`,
})
class NextHost {}

function classesOf(root: HTMLElement): Record<string, string[]> {
	return Object.fromEntries(
		SLOTS.map((slot) => {
			const element = root.querySelector(`[data-slot="${slot}"]`);
			return [slot, [...(element?.classList ?? [])].sort()];
		}),
	);
}

describe('HlmMessageScroller (next)', () => {
	it('gives every part the data-slot and the classes of the 1.x helm message scroller', async () => {
		const view = await render(NextHost);
		const nextClasses = classesOf(view.getByTestId('next'));

		expect(nextClasses).toEqual(classesOf(view.getByTestId('legacy')));
		for (const slot of SLOTS) expect(nextClasses[slot]?.length ?? 0).toBeGreaterThan(0);
	});

	it('keeps the provider out of the layout and labels the button by its direction', async () => {
		const view = await render(NextHost);
		const next = view.getByTestId('next');
		const provider = next.querySelector('[hlmMessageScrollerProvider]');

		expect(provider?.getAttribute('style')).toContain('display: contents');
		expect(next.querySelector('button')?.getAttribute('aria-label')).toBe('Scroll to end');
	});
});
