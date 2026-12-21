import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, pointer, settle, until } from './brn-select-testing.test';

const EXIT_STYLE = `
	@keyframes select-instant-exit {
		to {
			opacity: 0;
		}
	}
	.select-instant-exit[data-ending-style] {
		animation: select-instant-exit 10s linear !important;
	}
`;

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="open-externally" (click)="open.set(true)">Open externally</button>
		<div brnSelect [alignItemWithTrigger]="false" [(open)]="open">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal class="select-instant-exit" data-testid="popup">
				<div brnSelectItem value="a">a</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class InstantHost {
	public readonly open = signal(false);
}

type Fixture = ComponentFixture<InstantHost>;

async function render(): Promise<Fixture> {
	const fixture = TestBed.createComponent(InstantHost);
	await settle(fixture);
	return fixture;
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(element) => element.textContent?.trim() === name,
	);
	if (found === undefined) throw new Error(`no option named ${name}`);
	return found;
}

function positioner(): HTMLElement {
	const parent = get('popup').parentElement;
	if (parent === null) throw new Error('the popup has no positioner');
	return parent;
}

async function openWithMouse(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(document.activeElement).toBe(get('popup'));
	});
	expect(get('popup').hasAttribute('data-open')).toBe(true);
	expect(get('popup').hasAttribute('data-instant')).toBe(false);
}

async function openWithKey(fixture: Fixture, key: string): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard(key);
	await until(fixture, () => {
		expect(get('popup').hasAttribute('data-open')).toBe(true);
	});
}

async function closing(fixture: Fixture): Promise<HTMLElement> {
	await until(fixture, () => {
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
	});
	expect(get('popup').hasAttribute('data-open')).toBe(false);
	return get('popup');
}

describe('SelectPopup.test.tsx › data-instant on the rewrite', () => {
	const animations = document.createElement('style');
	animations.textContent = EXIT_STYLE;

	beforeEach(() => {
		document.head.append(animations);
	});

	afterEach(() => {
		animations.remove();
	});

	it('is "dismiss" when Escape closes the popup [sel-158]', async () => {
		const fixture = await render();
		await openWithMouse(fixture);

		await userEvent.keyboard('{Escape}');

		expect((await closing(fixture)).getAttribute('data-instant')).toBe('dismiss');
	});

	it('is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup [sel-159]', async () => {
		const fixture = await render();

		await openWithKey(fixture, '{Enter}');

		expect(get('popup').getAttribute('data-instant')).toBe('click');
		expect(positioner().getAttribute('data-instant')).toBe('click');
	});

	it('is "click" on the popup and the positioner when an arrow key opens the popup [sel-160]', async () => {
		const fixture = await render();

		await openWithKey(fixture, '{ArrowDown}');

		expect(get('popup').getAttribute('data-instant')).toBe('click');
		expect(positioner().getAttribute('data-instant')).toBe('click');
	});

	it('is absent when a mouse press on an item closes the popup [sel-162]', async () => {
		const fixture = await render();
		await openWithMouse(fixture);

		await userEvent.click(option('a'));

		const popup = await closing(fixture);
		expect(get('value').textContent?.trim()).toBe('a');
		expect(popup.hasAttribute('data-instant')).toBe(false);
	});

	it('is absent when a drag from the trigger releases on an item [sel-163]', async () => {
		const fixture = await render();
		get('trigger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});

		const a = option('a');
		pointer('pointerenter', a);
		for (let step = 0; step < 4; step += 1) {
			a.dispatchEvent(
				new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', buttons: 1, movementY: 2 }),
			);
		}
		await settle(fixture, 100);
		a.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }));

		const popup = await closing(fixture);
		expect(get('value').textContent?.trim()).toBe('a');
		expect(popup.hasAttribute('data-instant')).toBe(false);
	});

	it('is removed when a controlled `open` reopens the popup after a dismissal [sel-164]', async () => {
		const fixture = await render();
		await openWithMouse(fixture);
		await userEvent.keyboard('{Escape}');
		await closing(fixture);

		get('open-externally').click();
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});

		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});

	it('is removed when the prop closes a popup that a keyboard press opened [sel-166]', async () => {
		const fixture = await render();
		await openWithKey(fixture, '{Enter}');
		expect(get('popup').getAttribute('data-instant')).toBe('click');

		fixture.componentInstance.open.set(false);

		expect((await closing(fixture)).hasAttribute('data-instant')).toBe(false);
	});

	it('stays "dismiss" when the parent accepts an Escape close [sel-165]', async () => {
		const fixture = await render();
		await openWithKey(fixture, '{Enter}');

		await userEvent.keyboard('{Escape}');

		expect((await closing(fixture)).getAttribute('data-instant')).toBe('dismiss');
		expect(fixture.componentInstance.open()).toBe(false);
	});

	it('is removed when the prop reopens the popup during a dismissal [sel-167]', async () => {
		const fixture = await render();
		await openWithKey(fixture, '{Enter}');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);

		fixture.componentInstance.open.set(true);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});

		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});
});
