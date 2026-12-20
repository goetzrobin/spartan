import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { settle } from './brn-drawer-testing.test';
import { fireTouch } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" swipeDirection="down">
			<div brnDrawerViewport *brnDrawerPortal="let ctx; container: container()">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 200px; height: 200px">
					Content
					<div data-testid="target">Target</div>
					<div data-brn-swipe-ignore data-testid="ignored">Ignore</div>
				</div>
			</div>
		</div>
	`,
})
class ShadowHost {
	public readonly container = signal<ShadowRoot | null>(null);
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function renderInShadowRoot() {
	const host = document.body.appendChild(document.createElement('div'));
	const shadowRoot = host.attachShadow({ mode: 'open' });
	restores.push(() => host.remove());
	const fixture = TestBed.createComponent(ShadowHost);
	fixture.componentInstance.container.set(shadowRoot);
	await settle(fixture);
	const inShadow = (id: string): HTMLElement => {
		const element = shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);
		if (element === null)
			throw new Error(
				`No element with data-testid="${id}" is in the shadow root. The portal did not mount there. Fix: pass the shadow root as the portal container.`,
			);
		return element;
	};
	return { fixture, inShadow, shadowRoot };
}

describe('BrnDrawerViewport shadow root hit testing, from Base UI DrawerViewport.test.tsx', () => {
	it('uses shadow-root hit testing for touch swipe targets [drw-110]', async () => {
		const { fixture, inShadow, shadowRoot } = await renderInShadowRoot();
		const target = inShadow('target');
		const ignored = inShadow('ignored');
		const backdrop = inShadow('backdrop');
		const documentHit = document.elementFromPoint.bind(document);
		const shadowHit = shadowRoot.elementFromPoint.bind(shadowRoot);
		restores.push(() => {
			document.elementFromPoint = documentHit;
			shadowRoot.elementFromPoint = shadowHit;
		});
		document.elementFromPoint = () => target;
		shadowRoot.elementFromPoint = () => ignored;

		fireTouch(ignored, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');

		fireTouch(ignored, 'touchend', [{ clientX: 0, clientY: 0 }]);
		shadowRoot.elementFromPoint = () => target;
		fireTouch(target, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);

		expect(backdrop).toHaveAttribute('data-swiping', '');
	});

	it('starts a swipe inside a shadow root using real hit testing [drw-111]', async () => {
		const { fixture, inShadow } = await renderInShadowRoot();
		const popup = inShadow('popup');
		const backdrop = inShadow('backdrop');

		fireTouch(popup, 'touchstart', [{ clientX: 100, clientY: 100 }]);
		fireTouch(popup, 'touchmove', [{ clientX: 100, clientY: 125 }]);
		await settle(fixture);

		await expect.poll(() => backdrop.hasAttribute('data-swiping')).toBe(true);
		fireTouch(popup, 'touchend', [{ clientX: 100, clientY: 125 }]);
		await settle(fixture);
	});
});
