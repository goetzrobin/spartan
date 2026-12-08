import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCollapsibleImports } from '../index';
import { addStyles, allowMotion, PANEL_CONTENT } from './brn-collapsible-testing.test';

const imports = [...BrnCollapsibleImports];

const SLIDE_DOWN = `
	@keyframes panel-slide-down {
		from { height: 0; }
		to { height: var(--collapsible-panel-height); }
	}
`;
const SLIDE_UP = `
	@keyframes panel-slide-up {
		from { height: var(--collapsible-panel-height); }
		to { height: 0; }
	}
`;
const OPEN_ONLY = `${SLIDE_DOWN}
	.animation-test-panel[data-open] { overflow: hidden; animation: panel-slide-down 100ms linear; }
`;

async function setup(panel: string, css: string) {
	const cleanup = [allowMotion(), addStyles(css)];
	const view = await render(
		`<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Trigger</button>
			${panel}
		</brn-collapsible>`,
		{ imports },
	);
	view.fixture.detectChanges();
	return {
		view,
		user: userEvent.setup(),
		trigger: screen.getByRole('button', { name: 'Trigger' }),
		restore: () => {
			for (const undo of cleanup) undo();
		},
	};
}

const KEPT = `<div brnCollapsibleContent class="animation-test-panel" data-testid="panel">${PANEL_CONTENT}</div>`;

describe('BrnCollapsibleContent CSS animations', () => {
	const restores: (() => void)[] = [];
	afterEach(() => {
		for (const restore of restores.splice(0)) restore();
	});

	it('does not run the mount animation when initially open [col-14]', async () => {
		const { restore } = await setup(KEPT, OPEN_ONLY);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		expect(panel).toHaveAttribute('data-open');
		expect(panel.getAnimations().length).toBe(0);
		expect(getComputedStyle(panel).animationName).toBe('none');
	});

	it('animates on reopen after an initially open panel is removed by the render function [col-15]', async () => {
		const { user, trigger, restore } = await setup(
			`<div *brnCollapsiblePresence brnCollapsibleContent class="removable-animation-panel" data-testid="panel">
				${PANEL_CONTENT}
			</div>`,
			`@keyframes removable-panel-open { from { opacity: 0; } to { opacity: 1; } }
			.removable-animation-panel[data-open] { animation: removable-panel-open 10s linear; }`,
		);
		restores.push(restore);
		expect(screen.getByTestId('panel').getAnimations()).toHaveLength(0);

		await user.click(trigger);
		await waitFor(() => expect(screen.queryByTestId('panel')).toBe(null));

		await user.click(trigger);
		const panel = await screen.findByTestId('panel');
		expect(panel).toHaveAttribute('data-open');
		expect(getComputedStyle(panel).animationName).toBe('removable-panel-open');
		expect(panel.getAnimations()).toHaveLength(1);
	});

	it('still animates on close and reopen after being initially open [col-16]', async () => {
		const { user, trigger, restore } = await setup(
			KEPT,
			`${OPEN_ONLY}${SLIDE_UP}
			.animation-test-panel[data-closed] { overflow: hidden; animation: panel-slide-up 100ms linear; }`,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		expect(panel.getAnimations().length).toBe(0);

		await user.click(trigger);
		await waitFor(() => {
			expect({ closed: panel.hasAttribute('data-closed'), animations: panel.getAnimations().length }).toEqual({
				closed: true,
				animations: 1,
			});
		});
		await waitFor(() => expect(panel).toHaveAttribute('hidden'));

		await user.click(trigger);
		await waitFor(() => {
			expect({ open: panel.hasAttribute('data-open'), animations: panel.getAnimations().length }).toEqual({
				open: true,
				animations: 1,
			});
		});
	});

	it('restores measured dimensions before applying a closing keyframe animation [col-17]', async () => {
		const { user, trigger, restore } = await setup(
			`<div brnCollapsibleContent class="closing-animation-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
			`${SLIDE_UP}
			.closing-animation-panel[data-closed] { overflow: hidden; animation: panel-slide-up 100ms linear; }`,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		await waitFor(() => expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBe('auto'));

		await user.click(trigger);
		await waitFor(() => {
			expect({
				endingStyle: panel.hasAttribute('data-ending-style'),
				height: panel.style.getPropertyValue('--collapsible-panel-height'),
				animations: panel.getAnimations().length,
			}).toEqual({ endingStyle: true, height: expect.stringMatching(/px$/), animations: 1 });
		});
		await waitFor(() => expect(panel).toHaveAttribute('hidden'));
		expect(panel).not.toHaveAttribute('data-starting-style');
	});

	it('still animates on reopen after being initially open when only open keyframes are defined [col-18]', async () => {
		const { user, trigger, restore } = await setup(KEPT, OPEN_ONLY);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		expect(panel.getAnimations().length).toBe(0);

		await user.click(trigger);
		await waitFor(() => expect(panel).toHaveAttribute('data-closed'));

		await user.click(trigger);
		await waitFor(() => {
			expect({ open: panel.hasAttribute('data-open'), animations: panel.getAnimations().length }).toEqual({
				open: true,
				animations: 1,
			});
		});
		await waitFor(() => expect(panel.getAnimations().length).toBe(0));
		expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBe('auto');
	});
});
