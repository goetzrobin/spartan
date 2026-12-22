import { ChangeDetectionStrategy, Component, ErrorHandler, type Type, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, get, settle, until } from './brn-select-testing.test';

@Component({
	selector: 'brn-test-wrapped-trigger',
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<button brnSelectTrigger data-testid="trigger" [animate.leave]="leave()">Pick</button>
		}
	`,
})
class WrappedTrigger {
	public readonly shown = input(true);
	public readonly leave = input('');
}

@Component({
	imports: [BrnSelectImports, WrappedTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [id]="id()" [alignItemWithTrigger]="false" [modal]="false">
			@if (wrapped()) {
				<brn-test-wrapped-trigger />
			} @else {
				<button brnSelectTrigger data-testid="trigger">Pick</button>
			}
			<button brnSelectTrigger id="own" data-testid="own">Pick too</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup"><div brnSelectItem value="a">a</div></div>
		</div>
	`,
})
class RootIdHost {
	public readonly id = signal('first');
	public readonly wrapped = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect id="fruit">
			@if (first()) {
				<button brnSelectTrigger [id]="ids()[0]" data-testid="one">One</button>
			}
			@if (second()) {
				<button brnSelectTrigger [id]="ids()[1]" data-testid="two">Two</button>
			}
		</div>
	`,
})
class TwoTriggersHost {
	public readonly ids = signal<readonly [string | undefined, string | undefined]>([undefined, undefined]);
	public readonly first = signal(true);
	public readonly second = signal(true);
}

@Component({
	imports: [BrnSelectImports, WrappedTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect id="fruit">
			<brn-test-wrapped-trigger [shown]="!moved()" [leave]="leave()" />
			@if (moved()) {
				<button brnSelectTrigger data-testid="moved">Pick</button>
			}
		</div>
	`,
})
class MovedTriggerHost {
	public readonly moved = signal(false);
	public readonly leave = signal('');
}

const SAME_ID =
	'Error: BrnSelect: two triggers of one select use the id "fruit". ' +
	'A trigger without an id takes the id of the select, so only one trigger can go without. ' +
	'Fix: give the other trigger its own `id`.';

async function render<T>(host: Type<T>, setup: (host: T) => void): Promise<ComponentFixture<T>> {
	const fixture = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('the id of a select trigger', () => {
	const errors: string[] = [];
	beforeEach(() => {
		errors.length = 0;
		const handler: ErrorHandler = { handleError: (error) => errors.push(String(error)) };
		TestBed.configureTestingModule({ providers: [{ provide: ErrorHandler, useValue: handler }] });
	});

	it.each([
		['trigger', false],
		['trigger', true],
		['own', false],
	] as const)('keeps an open select on "%s" when the root id changes (wrapped: %s)', async (trigger, wrapped) => {
		const fixture = await render(RootIdHost, (host) => host.wrapped.set(wrapped));
		await userEvent.click(get(trigger));
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
		const before = get('popup').getBoundingClientRect();

		fixture.componentInstance.id.set('second');
		await settle(fixture, 50);

		expect([get('trigger').id, get('own').id]).toEqual(['second', 'own']);
		expect(get('popup').getBoundingClientRect().toJSON()).toEqual(before.toJSON());
		await userEvent.click(get(trigger));
		await until(fixture, () => expect(accessible('listbox')).toBeNull());
		expect(document.activeElement).toBe(get(trigger));
	});

	it('throws for two triggers without an id', async () => {
		await render(TwoTriggersHost, () => undefined);
		expect(errors).toEqual([SAME_ID]);
	});

	it('throws when a second trigger without an id is added later', async () => {
		const fixture = await render(TwoTriggersHost, (host) => host.second.set(false));
		expect(errors).toEqual([]);
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		expect(errors).toEqual([SAME_ID]);
	});

	it('throws when a trigger loses its own id beside one without', async () => {
		const fixture = await render(TwoTriggersHost, (host) => host.ids.set([undefined, 'two']));
		expect(errors).toEqual([]);
		fixture.componentInstance.ids.set([undefined, undefined]);
		await settle(fixture);
		expect(errors).toEqual([SAME_ID]);
	});

	it('lets one trigger replace another under the id of the root', async () => {
		const fixture = await render(TwoTriggersHost, (host) => host.second.set(false));
		fixture.componentInstance.first.set(false);
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		expect(errors).toEqual([]);
		expect(find('one')).toBeNull();
		expect(get('two').id).toBe('fruit');
	});

	it('lets a trigger replace one that another component removes in the same pass', async () => {
		const fixture = await render(MovedTriggerHost, () => undefined);
		fixture.componentInstance.moved.set(true);
		await settle(fixture);
		expect(errors).toEqual([]);
		expect(find('trigger')).toBeNull();
		expect(get('moved').id).toBe('fruit');
	});

	it('lets a trigger replace one that still plays its leave animation', async () => {
		TestBed.configureTestingModule({ animationsEnabled: true });
		const style = document.head.appendChild(document.createElement('style'));
		style.textContent =
			'@keyframes brn-test-leave { to { opacity: 0; } } ' +
			'.brn-test-leave { animation: brn-test-leave 10s !important; }';
		onTestFinished(() => style.remove());
		const fixture = await render(MovedTriggerHost, (host) => host.leave.set('brn-test-leave'));
		fixture.componentInstance.moved.set(true);
		await settle(fixture);

		expect([get('trigger').id, get('moved').id]).toEqual(['fruit', 'fruit']);
		expect(errors).toEqual([]);
	});

	it('lets two triggers swap their ids', async () => {
		const fixture = await render(TwoTriggersHost, (host) => host.ids.set(['one', 'two']));
		fixture.componentInstance.ids.set(['two', 'one']);
		await settle(fixture);
		expect(errors).toEqual([]);
		expect([get('one').id, get('two').id]).toEqual(['two', 'one']);
	});
});
