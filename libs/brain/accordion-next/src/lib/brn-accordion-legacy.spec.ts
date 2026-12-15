import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

const imports = [...BrnAccordionImports];

function openOrClosed(element: HTMLElement): string {
	const open = element.hasAttribute('data-open');
	const closed = element.hasAttribute('data-closed');
	if (open === closed) return `data-open ${open} and data-closed ${closed}`;
	return open ? 'open' : 'closed';
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="['open']">
			<div brnAccordionItem value="open">
				<h3>
					<button brnAccordionTrigger data-testid="lazy-trigger1">Item 1</button>
				</h3>
				<brn-accordion-content data-testid="lazy-content1">
					<ng-template brnAccordionContentLazy>
						<span data-testid="lazy-inner1">Lazy Content 1</span>
					</ng-template>
				</brn-accordion-content>
			</div>
			<div brnAccordionItem>
				<h3>
					<button brnAccordionTrigger data-testid="lazy-trigger2">Item 2</button>
				</h3>
				<brn-accordion-content data-testid="lazy-content2">
					<ng-template brnAccordionContentLazy>
						<span data-testid="lazy-inner2">Lazy Content 2</span>
					</ng-template>
				</brn-accordion-content>
			</div>
		</div>
	`,
})
class BrnAccordionLazySpec {}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion>
			<div brnAccordionItem>
				<h3>
					<button brnAccordionTrigger data-testid="no-default-trigger1">Item 1</button>
				</h3>
				<brn-accordion-content data-testid="no-default-content1">
					<ng-template brnAccordionContentLazy>
						<span data-testid="no-default-inner1">Lazy Content 1</span>
					</ng-template>
				</brn-accordion-content>
			</div>
		</div>
	`,
})
class BrnAccordionLazyNoDefaultSpec {}

describe('BrnAccordionContentLazy', () => {
	it('should render lazy content for an initially opened item [old-acc-1, ng-acc-1]', async () => {
		await render(BrnAccordionLazySpec);
		expect(screen.getByTestId('lazy-inner1')).toBeTruthy();
	});

	it('should NOT render lazy content for a closed item [old-acc-2, ng-acc-1]', async () => {
		await render(BrnAccordionLazySpec);
		expect(screen.queryByTestId('lazy-inner2')).toBeNull();
	});

	it('should render lazy content when an item is opened [old-acc-3, ng-acc-1]', async () => {
		const view = await render(BrnAccordionLazySpec);
		screen.getByTestId('lazy-trigger2').click();
		view.fixture.detectChanges();
		expect(screen.getByTestId('lazy-inner2')).toBeTruthy();
	});

	it('should preserve previously-rendered lazy content when the item is closed again [old-acc-4, ng-acc-2]', async () => {
		const view = await render(BrnAccordionLazySpec);
		screen.getByTestId('lazy-trigger2').click();
		view.fixture.detectChanges();
		expect(screen.getByTestId('lazy-inner2')).toBeTruthy();

		screen.getByTestId('lazy-trigger2').click();
		await settle(view.fixture);
		expect(screen.getByTestId('lazy-content2')).toHaveAttribute('data-closed', '');
		expect(screen.getByTestId('lazy-content2')).not.toHaveAttribute('data-open');
		expect(screen.getByTestId('lazy-inner2')).toBeTruthy();
	});

	it('should only instantiate lazy content once across multiple open/close toggles [old-acc-5, ng-acc-2]', async () => {
		const view = await render(BrnAccordionLazySpec);
		screen.getByTestId('lazy-trigger2').click();
		view.fixture.detectChanges();
		const firstRender = screen.getByTestId('lazy-inner2');

		screen.getByTestId('lazy-trigger2').click();
		await settle(view.fixture);
		screen.getByTestId('lazy-trigger2').click();
		await settle(view.fixture);

		expect(screen.getByTestId('lazy-inner2')).toBe(firstRender);
		expect(screen.getAllByText('Lazy Content 2')).toHaveLength(1);
	});
});

describe('BrnAccordionContentLazy with no initially opened item', () => {
	it('should not render any lazy content when no item is opened [old-acc-6, ng-acc-1]', async () => {
		await render(BrnAccordionLazyNoDefaultSpec);
		expect(screen.queryByTestId('no-default-inner1')).toBeNull();
	});

	it('should render lazy content when the item is opened [old-acc-7, ng-acc-1]', async () => {
		const view = await render(BrnAccordionLazyNoDefaultSpec);
		screen.getByTestId('no-default-trigger1').click();
		view.fixture.detectChanges();
		expect(screen.getByTestId('no-default-inner1')).toBeTruthy();
	});
});

function contentHeight(): number {
	const content = screen.getByRole('region');
	return Number.parseFloat(getComputedStyle(content).getPropertyValue('--brn-accordion-content-height')) || 0;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="['open']">
			<div brnAccordionItem value="open">
				<h3>
					<button brnAccordionTrigger>Item</button>
				</h3>
				<brn-accordion-content style="display: block; overflow: hidden">
					<div>
						<div [style.height.px]="200">body</div>
						@if (extra()) {
							<div [style.height.px]="100">extra</div>
						}
					</div>
				</brn-accordion-content>
			</div>
		</div>
	`,
})
class DynamicContentSpec {
	public readonly extra = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="['open']">
			<div brnAccordionItem value="open">
				<h3>
					<button brnAccordionTrigger>Item</button>
				</h3>
				<brn-accordion-content style="display: block; overflow: hidden">
					{{ leading }}
					<div [style.height.px]="200">body</div>
				</brn-accordion-content>
			</div>
		</div>
	`,
})
class LeadingTextNodeSpec {
	public readonly leading = 'leading text';
}

describe('BrnAccordionContent dimensions', () => {
	it('measures the natural content height of an open item [old-acc-8]', async () => {
		await render(DynamicContentSpec);
		await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(200));
	});

	it('re-measures when content is added while open [old-acc-9, ng-acc-10]', async () => {
		const { fixture } = await render(DynamicContentSpec);
		await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(200));

		fixture.componentInstance.extra.set(true);
		fixture.detectChanges();

		await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(300));
	});

	it('includes a leading text node in the measured height [old-acc-10, ng-acc-10]', async () => {
		await render(LeadingTextNodeSpec);
		const region = screen.getByRole('region');
		await waitFor(() => expect(contentHeight()).toBe(region.scrollHeight));
		expect(contentHeight()).toBeGreaterThan(200);
	});
});

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="['open']">
			<div brnAccordionItem value="open">
				<h3>
					<button brnAccordionTrigger data-testid="first-trigger">One</button>
				</h3>
				<brn-accordion-content>{{ probe() }}</brn-accordion-content>
			</div>
			<div brnAccordionItem>
				<h3>
					<button brnAccordionTrigger data-testid="other-trigger">Two</button>
				</h3>
				<brn-accordion-content>Two</brn-accordion-content>
			</div>
		</div>
	`,
})
class AccordionFocusDuringRenderSpec {
	public readonly armed = signal(false);
	public readonly onRender = signal<() => void>(() => undefined);

	probe(): string {
		if (this.armed()) this.onRender()();
		return '';
	}
}

describe('BrnAccordion during change detection', () => {
	const duringRender = async (act: () => void) => {
		const errors: unknown[] = [];
		const error = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		try {
			const { fixture, detectChanges } = await render(AccordionFocusDuringRenderSpec);
			fixture.componentInstance.onRender.set(act);
			fixture.componentInstance.armed.set(true);
			expect(() => {
				detectChanges();
			}).not.toThrow();
			await settle(fixture);
		} finally {
			error.mockRestore();
		}
		expect(errors.filter((entry) => String(entry).includes('NG0600'))).toEqual([]);
		expect(errors).toEqual([]);
	};

	it('does not throw NG0600 when the focus monitor emits during change detection [old-acc-11, ng-acc-9]', () =>
		duringRender(() => {
			screen.getByTestId('first-trigger').focus();
			screen.getByTestId('first-trigger').blur();
		}));

	it('does not throw NG0600 when a trigger receives focus during change detection [old-acc-12, ng-acc-9]', () =>
		duringRender(() => {
			screen.getByTestId('other-trigger').dispatchEvent(new FocusEvent('focus'));
			screen.getByTestId('other-trigger').focus();
		}));
});

describe('BrnAccordionItem, the 1.x API', () => {
	const isNotFirst = (open: unknown) => open !== 'first';
	const TEMPLATE = `
		<div brnAccordion #accordion="brnAccordion" [type]="type" [(value)]="value" data-testid="root">
			<div brnAccordionItem #first="brnAccordionItem" value="first" (openChange)="openChange($event)" (stateChange)="stateChange($event)" data-testid="first">
				<h3><button brnAccordionTrigger>One</button></h3>
				<div brnAccordionContent>One</div>
			</div>
			<div brnAccordionItem value="second" [disabled]="true" data-testid="second">
				<h3><button brnAccordionTrigger>Two</button></h3>
				<div brnAccordionContent>Two</div>
			</div>
			<div brnAccordionItem value="third" data-testid="third">
				<h3><button brnAccordionTrigger>Three</button></h3>
				<div brnAccordionContent>Three</div>
			</div>
		</div>
		<button (click)="value = value.includes('first') ? value.filter(isNotFirst) : [...value, 'first']">flip</button>
		<button (click)="first.toggle()">toggle</button>
		<button (click)="accordion.openAll()">open all</button>
		<button (click)="accordion.closeAll()">close all</button>`;

	const setup = async (type: 'single' | 'multiple' = 'single') => {
		const openChange = vi.fn();
		const stateChange = vi.fn();
		const view = await render(TEMPLATE, {
			imports,
			componentProperties: { type, value: [] as readonly unknown[], isNotFirst, openChange, stateChange },
		});
		await settle(view.fixture);
		const press = async (name: string) => {
			fireEvent.click(screen.getByRole('button', { name }));
			await settle(view.fixture);
		};
		const states = () => ['first', 'second', 'third'].map((id) => openOrClosed(screen.getByTestId(id)));
		return { view, press, states, openChange, stateChange };
	};

	it('opens and closes an item through the value of the accordion, without emitting', async () => {
		const { press, states, openChange } = await setup();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-state');
		expect(screen.getByTestId('root').querySelectorAll('[brnaccordionitem][data-open]')).toHaveLength(0);
		await press('flip');
		expect(states()).toEqual(['open', 'closed', 'closed']);
		expect(screen.getByTestId('root').querySelectorAll('[brnaccordionitem][data-open]')).toHaveLength(1);
		await press('flip');
		expect(states()).toEqual(['closed', 'closed', 'closed']);
		expect(openChange).not.toHaveBeenCalled();
	});

	it('keeps a bound value in step with a press through valueChange', async () => {
		const { press, states, openChange, stateChange, view } = await setup();
		await press('One');
		expect(states()).toEqual(['open', 'closed', 'closed']);
		expect(openChange).toHaveBeenLastCalledWith(true);
		expect(stateChange).toHaveBeenLastCalledWith('open');
		expect(view.fixture.componentInstance).toMatchObject({ value: ['first'] });
		await press('flip');
		expect(states()).toEqual(['closed', 'closed', 'closed']);
		await press('flip');
		expect(states()).toEqual(['open', 'closed', 'closed']);
		await press('One');
		expect(states()).toEqual(['closed', 'closed', 'closed']);
		expect(openChange).toHaveBeenLastCalledWith(false);
		expect(stateChange).toHaveBeenLastCalledWith('closed');
	});

	it('opens and closes an item through toggle(), emitting each change once', async () => {
		const { press, states, openChange } = await setup();
		await press('toggle');
		expect(states()).toEqual(['open', 'closed', 'closed']);
		expect(openChange.mock.calls).toEqual([[true]]);
		await press('toggle');
		expect(states()).toEqual(['closed', 'closed', 'closed']);
		expect(openChange.mock.calls).toEqual([[true], [false]]);
	});

	it('opens every enabled item through openAll() and closes them through closeAll() when multiple', async () => {
		const { press, states, openChange } = await setup('multiple');
		await press('open all');
		expect(states()).toEqual(['open', 'closed', 'open']);
		expect(openChange.mock.calls).toEqual([[true]]);
		await press('close all');
		expect(states()).toEqual(['closed', 'closed', 'closed']);
		expect(openChange.mock.calls).toEqual([[true], [false]]);
	});

	it('leaves the open item of an accordion that may not collapse open through closeAll() and toggle()', async () => {
		const view = await render(
			`<div brnAccordion #accordion="brnAccordion" [collapsible]="false" [defaultValue]="['one']">
				<div brnAccordionItem #first="brnAccordionItem" value="one" data-testid="first">
					<h3><button brnAccordionTrigger>One</button></h3>
				</div>
			</div>
			<button (click)="accordion.closeAll()">close all</button>
			<button (click)="first.toggle()">toggle</button>`,
			{ imports },
		);
		await settle(view.fixture);
		fireEvent.click(screen.getByRole('button', { name: 'close all' }));
		await settle(view.fixture);
		expect(openOrClosed(screen.getByTestId('first'))).toBe('open');
		fireEvent.click(screen.getByRole('button', { name: 'toggle' }));
		await settle(view.fixture);
		expect(openOrClosed(screen.getByTestId('first'))).toBe('open');
	});

	it('warns and opens nothing through openAll() when single', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const { press, states } = await setup();
			await press('open all');
			expect(states()).toEqual(['closed', 'closed', 'closed']);
			expect(warn).toHaveBeenCalledWith(
				'BrnAccordion: openAll() is only available with type="multiple". ' +
					'An accordion of type "single" keeps at most one item open. ' +
					'Fix: set `type="multiple"` on the accordion.',
			);
		} finally {
			warn.mockRestore();
		}
	});
});
