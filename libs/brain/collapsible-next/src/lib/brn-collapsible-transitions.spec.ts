import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCollapsibleImports } from '../index';
import { addStyles, allowMotion, frame, PANEL_CONTENT, settle } from './brn-collapsible-testing.test';

const imports = [...BrnCollapsibleImports];

const TRANSITION = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition: height 100ms linear;
	}
	.transition-test-panel[data-starting-style],
	.transition-test-panel[data-ending-style] {
		height: 0;
	}
`;

async function setup(root: string, panel: string, css: string) {
	const cleanup = [allowMotion(), addStyles(css)];
	const view = await render(
		`<brn-collapsible ${root}>
			<button brnCollapsibleTrigger>Trigger</button>
			${panel}
		</brn-collapsible>`,
		{ imports },
	);
	view.fixture.detectChanges();
	return {
		view,
		trigger: screen.getByRole('button', { name: 'Trigger' }),
		restore: () => {
			for (const undo of cleanup) undo();
		},
	};
}

function height(panel: HTMLElement): string {
	return panel.style.getPropertyValue('--collapsible-panel-height');
}

describe('BrnCollapsiblePanel CSS transitions', () => {
	const restores: (() => void)[] = [];
	afterEach(() => {
		for (const restore of restores.splice(0)) restore();
	});

	it('applies data-starting-style while opening [col-6]', async () => {
		const { trigger, restore } = await setup(
			'',
			`<div brnCollapsiblePanel class="transition-test-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
			TRANSITION,
		);
		restores.push(restore);
		fireEvent.click(trigger);
		const panel = screen.getByTestId('panel');
		expect(panel).toHaveAttribute('data-starting-style');
		expect(panel).toHaveAttribute('data-open');
		expect(height(panel)).toMatch(/px$/);
		expect(getComputedStyle(panel).height).toBe('0px');

		await waitFor(() => expect(panel).not.toHaveAttribute('data-starting-style'));
		expect(panel.getAnimations().length).toBe(1);
		await waitFor(() => expect(height(panel)).toBe('auto'));
		expect(panel.getAnimations().length).toBe(0);
	});

	it('restores a measured height before applying closing transition styles [col-7]', async () => {
		const { trigger, restore } = await setup(
			'defaultOpen',
			`<div brnCollapsiblePanel class="transition-test-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
			TRANSITION,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		await waitFor(() => expect(height(panel)).toBe('auto'));

		await userEvent.setup().click(trigger);
		await waitFor(() => {
			expect({ endingStyle: panel.hasAttribute('data-ending-style'), height: height(panel) }).toEqual({
				endingStyle: true,
				height: expect.stringMatching(/px$/),
			});
		});
		await waitFor(() => expect(panel).toHaveAttribute('hidden'));
		expect(panel).not.toHaveAttribute('data-ending-style');
		expect(height(panel)).toBe('auto');
	});

	it('should set data-exit when it closes via user interaction [ngcol-37]', async () => {
		const { trigger, restore } = await setup(
			'defaultOpen',
			`<div brnCollapsiblePanel class="transition-test-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
			TRANSITION,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		fireEvent.click(trigger);
		expect(panel).toHaveAttribute('data-exit');
		expect(panel).not.toHaveAttribute('data-enter');
		await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
		expect(panel).toHaveAttribute('data-exit');
		await waitFor(() => expect(panel).toHaveAttribute('hidden'));
		expect(panel).not.toHaveAttribute('data-exit');
	});

	it('unmounts a zero-size panel without waiting for unrelated transitions [col-8]', async () => {
		const { trigger, view, restore } = await setup(
			'defaultOpen',
			`<div *brnCollapsiblePresence brnCollapsiblePanel class="zero-size-panel" data-testid="panel"></div>`,
			`.zero-size-panel { overflow: hidden; width: 0; height: 0; opacity: 1; transition: opacity 10s linear; }
			.zero-size-panel[data-ending-style] { opacity: 0; }`,
		);
		restores.push(restore);
		expect(screen.getByTestId('panel')).toHaveAttribute('data-open');
		fireEvent.click(trigger);
		await frame();
		view.fixture.detectChanges();
		expect(screen.queryByTestId('panel')).toBe(null);
	});

	it('preserves inline alignment styles while measuring an opening panel [col-10]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		restores.push(() => {
			warn.mockRestore();
		});
		const { trigger, view, restore } = await setup(
			'',
			`<div brnCollapsiblePanel class="mixed-motion-panel" data-testid="panel" style="justify-content: center">
				${PANEL_CONTENT}
			</div>`,
			`@keyframes panel-fade-in { from { opacity: 0; } to { opacity: 1; } }
			.mixed-motion-panel {
				height: var(--collapsible-panel-height);
				transition: height 100ms linear;
				animation: panel-fade-in 100ms linear;
			}
			.mixed-motion-panel[data-starting-style] { height: 0; }`,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		fireEvent.click(trigger);
		expect(panel).toHaveAttribute('data-starting-style');
		expect(panel.style.getPropertyValue('justify-content')).toBe('initial');
		expect(panel.style.getPropertyPriority('justify-content')).toBe('important');
		expect(warn).toHaveBeenCalledWith(
			'BrnCollapsiblePanel: CSS transitions and CSS animations both detected on a collapsible panel. ' +
				'The panel follows only its transitions, so the animation is cut off. ' +
				'Fix: keep either the `transition` or the `animation` of the panel, not both.',
		);

		await frame();
		view.fixture.detectChanges();
		expect(panel.style.justifyContent).toBe('center');
		expect(panel.style.getPropertyPriority('justify-content')).toBe('');
	});

	it('gives the alignment styles back when the panel is closed before it was measured', async () => {
		const { view, restore } = await setup(
			'#collapsible="brnCollapsible"',
			`<div brnCollapsiblePanel class="transition-test-panel" data-testid="panel" style="justify-content: center">
				${PANEL_CONTENT}
			</div>
			<button data-testid="twice" (click)="collapsible.toggle(); collapsible.toggle()">twice</button>`,
			TRANSITION,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		fireEvent.click(screen.getByTestId('twice'));
		await settle(view.fixture);
		expect(panel).toHaveAttribute('hidden');
		expect(panel.style.justifyContent).toBe('center');
		expect(panel.style.getPropertyPriority('justify-content')).toBe('');
	});

	it('runs the open transition to its end while the content is being observed', async () => {
		const { trigger, restore } = await setup(
			'',
			`<div brnCollapsiblePanel class="transition-test-panel" data-testid="panel"><div style="height: 120px">tall</div></div>`,
			`${TRANSITION} .transition-test-panel { transition-duration: 10s; }`,
		);
		restores.push(restore);
		const panel = screen.getByTestId('panel');
		const heights: number[] = [];
		fireEvent.click(trigger);
		await waitFor(() => expect(panel).not.toHaveAttribute('data-starting-style'));
		const running = panel.getAnimations();
		expect(running.length).toBe(1);
		for (const transition of running) transition.currentTime = 5000;
		for (let sample = 0; sample < 3; sample++) {
			await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
			heights.push(panel.getBoundingClientRect().height);
		}
		expect(heights.every((height) => height >= 60 && height < 120)).toBe(true);
		expect(panel.getAnimations().map((transition) => running.indexOf(transition))).toEqual([0]);
		expect(panel.style.height).toBe('');
		for (const transition of running) transition.currentTime = 9900;
		await waitFor(() => expect(height(panel)).toBe('auto'));
		expect(panel.getBoundingClientRect().height).toBe(120);
	});

	it('keeps exit transitions working after a close is interrupted by reopening [col-11]', async () => {
		const { trigger, restore } = await setup(
			'defaultOpen',
			`<div brnCollapsiblePanel class="interruptible-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
			`.interruptible-panel {
				overflow: hidden;
				height: var(--collapsible-panel-height);
				transition: height 10s linear;
			}
			.interruptible-panel[data-starting-style],
			.interruptible-panel[data-ending-style] { height: 0; }`,
		);
		restores.push(restore);
		const user = userEvent.setup();
		const panel = screen.getByTestId('panel');

		await user.click(trigger);
		await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));

		await user.click(trigger);
		await waitFor(() => expect(panel).toHaveAttribute('data-open'));
		await waitFor(() => expect(panel).not.toHaveAttribute('data-starting-style'));

		fireEvent.click(trigger);
		await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
		expect(panel.getAnimations().length).toBe(1);
		expect(screen.getByTestId('panel')).toBe(panel);
	});

	it('keeps the measured size when an open animation finishes during a close commit [col-12]', async () => {
		const animation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
		animation.play();
		restores.push(() => {
			animation.cancel();
		});
		const { trigger, view, restore } = await setup(
			'',
			`<div brnCollapsiblePanel style="transition: height 10s linear">${PANEL_CONTENT}</div>`,
			'',
		);
		restores.push(restore);
		const panel = screen.getByText(PANEL_CONTENT);
		const watched = { open: false };
		panel.getAnimations = () => {
			if (!panel.hasAttribute('data-open') || panel.hasAttribute('data-starting-style')) return [];
			watched.open = true;
			return [animation];
		};

		fireEvent.click(trigger);
		await waitFor(() => expect(watched.open).toBe(true));
		expect(height(panel)).toMatch(/px$/);

		fireEvent.click(trigger);
		expect(panel).toHaveAttribute('data-closed');
		animation.finish();
		await Promise.resolve();
		view.fixture.detectChanges();
		expect(panel).toHaveAttribute('data-closed');
		expect(height(panel)).toMatch(/px$/);
	});

	it('does not restart the entrance transition when a close animation finishes after reopening [col-13]', async () => {
		const closing = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
		closing.play();
		restores.push(() => {
			closing.cancel();
		});
		const { trigger, view, restore } = await setup(
			'defaultOpen',
			`<div *brnCollapsiblePresence brnCollapsiblePanel style="transition: height 10s linear">${PANEL_CONTENT}</div>`,
			'',
		);
		restores.push(restore);
		const panel = screen.getByText(PANEL_CONTENT);
		const watched = { closing: false };
		panel.getAnimations = () => {
			if (!panel.hasAttribute('data-ending-style')) return [];
			watched.closing = true;
			return [closing];
		};

		fireEvent.click(trigger);
		await waitFor(() => expect(watched.closing).toBe(true));

		fireEvent.click(trigger);
		await waitFor(() => expect(panel).toHaveAttribute('data-open'));
		await waitFor(() => expect(panel).not.toHaveAttribute('data-starting-style'));

		closing.finish();
		await Promise.resolve();
		await settle(view.fixture, 1);
		expect(panel).toHaveAttribute('data-open');
		expect(panel).not.toHaveAttribute('data-starting-style');
		expect(screen.getByText(PANEL_CONTENT)).toBe(panel);
	});
});

describe('the trigger of a collapsible that animates', () => {
	it('has the starting and the ending style while the root has them, as the Base UI trigger', async () => {
		const { view, trigger, restore } = await setup(
			'data-testid="root"',
			'<div brnCollapsiblePanel class="transition-test-panel">Panel</div>',
			TRANSITION,
		);
		const root = screen.getByTestId('root');
		const records: MutationRecord[] = [];
		const observer = new MutationObserver((seen) => {
			records.push(...seen);
		});
		const changesOf = (part: Element) =>
			records.filter(({ target }) => target === part).map(({ attributeName }) => attributeName);
		try {
			observer.observe(root, {
				attributes: true,
				subtree: true,
				attributeFilter: ['data-starting-style', 'data-ending-style'],
			});
			fireEvent.click(trigger);
			await waitFor(() => expect(changesOf(root)).toEqual(['data-starting-style', 'data-starting-style']));
			fireEvent.click(trigger);
			await waitFor(() => expect(changesOf(root).slice(2)).toEqual(['data-ending-style', 'data-ending-style']));
			await settle(view.fixture);
			expect(changesOf(trigger)).toEqual(changesOf(root));
		} finally {
			observer.disconnect();
			restore();
		}
	});
});
