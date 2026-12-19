import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails, type BrnDrawerSnapPoint } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, fireTouch, pointHitsAt, selectText } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; top: 0; left: 0; width: 300px; height: 200px';
const HIDDEN = 'position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%)';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span data-testid="outside">Outside</span>
		@if (shown()) {
			<div
				brnDrawer
				[open]="open()"
				(openChangeDetails)="changed($event)"
				[snapPoints]="snapPoints()"
				[keepMounted]="keepMounted()"
				swipeDirection="down"
			>
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${VIEWPORT}">
					<div brnDrawerBackdrop data-testid="backdrop"></div>
					@if (popupShown()) {
						<div brnDrawerPopup data-testid="popup" style="${POPUP}">
							<div brnDrawerContent data-testid="content">Content</div>
							<button type="button" data-testid="button">Action</button>
							<input type="range" data-testid="range" />
							<div role="group">
								<div style="position: relative">
									<div></div>
									<div style="position: absolute">
										<input type="range" data-testid="thumb-input" value="50" style="${HIDDEN}" />
									</div>
								</div>
							</div>
							<input data-testid="input" value="Selectable text" />
							<textarea data-testid="textarea">Selectable text</textarea>
							<div contenteditable="true" data-testid="editable">Selectable text</div>
							<span data-testid="text">Selectable text</span>
							<button brnDrawerClose data-testid="close">Close</button>
						</div>
					}
				</div>
			</div>
		}
	`,
})
class EndHost {
	public readonly shown = signal(true);
	public readonly open = signal(true);
	public readonly popupShown = signal(true);
	public readonly keepMounted = signal(false);
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[] | undefined>(undefined);
	public readonly changes: BrnDrawerChangeDetails[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

async function render(setup: (host: EndHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(EndHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

const restores: (() => void)[] = [];

function hit(element: Element): void {
	restores.push(pointHitsAt(() => element));
}

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
	vi.restoreAllMocks();
});

async function expectSelectionKeepsTouch(id: string): Promise<void> {
	const fixture = await render();
	const popup = need('popup');
	const field = need(id);
	field.focus();
	if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
		field.setSelectionRange(0, 5);
	} else {
		const node = field.firstChild;
		if (node === null) throw new Error(`The element "${id}" has no text. The test selects its first five letters.`);
		selectText(node, 5);
	}
	hit(popup);

	fireTouch(popup, 'touchstart', [{ clientX: 0, clientY: 0 }]);
	await settle(fixture);
	expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	const dispatched = fireTouch(popup, 'touchmove', [{ clientX: 0, clientY: 10 }]);
	await settle(fixture);

	expect(dispatched).toBe(true);
	expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	window.getSelection()?.removeAllRanges();
}

describe('BrnDrawerViewport ending and cleaning up a swipe, from Base UI DrawerViewport.test.tsx', () => {
	it('ends swipe drag when the primary mouse button is released mid-gesture [drw-180]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		const backdrop = need('backdrop');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 8 });
		await settle(fixture);
		expect(backdrop).toHaveAttribute('data-swiping', '');

		firePointerAt(viewport, 'pointermove', { x: 0, y: 12, buttons: 2 });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');

		firePointerAt(viewport, 'pointermove', { x: 0, y: 30, buttons: 0 });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');
	});

	it('cleans up when the popup unmounts during an active swipe [drw-182]', async () => {
		const fixture = await render((host) => host.snapPoints.set(['100px', '200px']));
		const viewport = need('viewport');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 20 });
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');

		fixture.componentInstance.popupShown.set(false);
		await settle(fixture);
		firePointerAt(viewport, 'pointermove', { x: 0, y: 30 });
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');

		firePointerAt(viewport, 'pointerup', { x: 0, y: 30 });
		await settle(fixture);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('does not start pointer swipes while a closed drawer remains mounted [drw-183]', async () => {
		const fixture = await render((host) => host.keepMounted.set(true));
		const viewport = need('viewport');
		const popup = need('popup');
		hit(popup);

		need('close').click();
		await settle(fixture);
		expect(popup).toHaveAttribute('data-closed', '');
		fixture.componentInstance.changes.length = 0;

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 100 });
		await settle(fixture);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('clears a selection whose endpoints are popup elements [drw-184]', async () => {
		await render();
		const popup = need('popup');
		const removeAllRanges = vi.fn();
		const fake: Pick<Selection, 'anchorNode' | 'focusNode' | 'isCollapsed' | 'removeAllRanges'> = {
			anchorNode: popup,
			focusNode: popup,
			isCollapsed: false,
			removeAllRanges,
		};
		vi.spyOn(document, 'getSelection').mockReturnValue(fake as Selection);
		hit(popup);

		firePointerAt(need('viewport'), 'pointerdown', { x: 0, y: 0 });

		expect(removeAllRanges).toHaveBeenCalledTimes(1);
	});

	it('preserves an expanded touch selection whose focus endpoint is in the popup [drw-185]', async () => {
		const fixture = await render();
		const popup = need('popup');
		const fake: Pick<Selection, 'anchorNode' | 'focusNode' | 'isCollapsed' | 'containsNode'> = {
			anchorNode: need('outside'),
			focusNode: popup,
			isCollapsed: false,
			containsNode: () => false,
		};
		vi.spyOn(document, 'getSelection').mockReturnValue(fake as Selection);
		hit(popup);

		fireTouch(popup, 'touchstart', [{ clientX: 0, clientY: 100 }]);
		fireTouch(popup, 'touchmove', [{ clientX: 0, clientY: 140 }]);
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('ignores compatibility touch pointer gestures with real displacement [drw-187]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0, pointerType: 'touch' });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 1, pointerType: 'touch' });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 100, pointerType: 'touch' });
		firePointerAt(viewport, 'pointerup', { x: 0, y: 100, pointerType: 'touch' });
		firePointerAt(viewport, 'pointercancel', { x: 0, y: 100, pointerType: 'touch' });
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
	});
});

describe('BrnDrawerViewport touch moves, from Base UI DrawerViewport.test.tsx', () => {
	it('prevents touchmove when there is no scroll container [drw-136]', async () => {
		const fixture = await render();
		const popup = need('popup');
		hit(popup);

		fireTouch(popup, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		const notPrevented = fireTouch(popup, 'touchmove', [{ clientX: 0, clientY: 10 }]);
		await settle(fixture);

		expect(notPrevented).toBe(false);
		expect(need('backdrop')).toHaveAttribute('data-swiping');
	});

	it('does not start swiping when adjusting input selection handles [drw-139]', async () => {
		await expectSelectionKeepsTouch('input');
	});

	it('does not start swiping when adjusting textarea selection handles [drw-140]', async () => {
		await expectSelectionKeepsTouch('textarea');
	});

	it('does not start swiping when adjusting contenteditable selection handles [drw-141]', async () => {
		await expectSelectionKeepsTouch('editable');
	});

	it('does not start swiping when adjusting regular text selection handles [drw-142]', async () => {
		await expectSelectionKeepsTouch('text');
	});

	it('does not block touchmove on native range inputs [drw-137]', async () => {
		const fixture = await render();
		const range = need('range');

		fireTouch(range, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		const dispatched = fireTouch(range, 'touchmove', [{ clientX: 20, clientY: 0 }]);
		await settle(fixture);

		expect(dispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('does not block touchmove on slider thumb range inputs [drw-138]', async () => {
		const fixture = await render();
		const sliderInput = need('thumb-input');

		fireTouch(sliderInput, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		const dispatched = fireTouch(sliderInput, 'touchmove', [{ clientX: 20, clientY: 0 }]);
		await settle(fixture);

		expect(dispatched).toBe(true);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});
});
