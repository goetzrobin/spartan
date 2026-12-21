import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnSelect [multiple]="multiple()" [defaultValue]="defaultValue()">
				<button brnSelectTrigger data-testid="trigger" aria-label="Option"></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="">Select</div>
					<div brnSelectItem value="1">Option 1</div>
				</div>
			</div>
		</div>
	`,
})
class FieldHost {
	public readonly multiple = signal(false);
	public readonly defaultValue = signal<unknown>(null);
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(host);
	setup(fixture.componentInstance);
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

async function open(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('popup').checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

async function click(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
	await userEvent.click(element);
	await settle(fixture);
}

describe('SelectRoot.test.tsx › Field marks on the trigger', () => {
	it('[data-touched] [sel-264]', async () => {
		const fixture = await render(FieldHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-dirty')).toBe(false);

		trigger.focus();
		trigger.blur();
		await settle(fixture);

		expect(trigger.getAttribute('data-touched')).toBe('');
	});

	it('[data-dirty] [sel-265]', async () => {
		const fixture = await render(FieldHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-dirty')).toBe(false);

		await open(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await click(fixture, option('Option 1'));

		expect(trigger.getAttribute('data-dirty')).toBe('');
	});

	it('adds [data-filled] attribute when filled [sel-266]', async () => {
		const fixture = await render(FieldHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-filled')).toBe(false);

		await open(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await click(fixture, option('Option 1'));
		expect(trigger.getAttribute('data-filled')).toBe('');

		await open(fixture);
		expect(get('popup').hasAttribute('data-filled')).toBe(false);
	});

	it('adds [data-filled] attribute when already filled [sel-267]', async () => {
		await render(FieldHost, (host) => host.defaultValue.set('1'));

		expect(get('trigger').hasAttribute('data-filled')).toBe(true);
	});

	it.each([
		['multiple value is empty [sel-270]', null],
		['multiple defaultValue is empty array [sel-271]', []],
	])('does not add [data-filled] attribute when %s', async (_name, start) => {
		const fixture = await render(FieldHost, (host) => {
			host.multiple.set(true);
			host.defaultValue.set(start);
		});
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-filled')).toBe(false);

		await open(fixture);
		await click(fixture, option('Option 1'));
		expect(trigger.getAttribute('data-filled')).toBe('');

		await click(fixture, option('Option 1'));
		expect(trigger.hasAttribute('data-filled')).toBe(false);
	});

	it('[data-focused] [sel-272]', async () => {
		const fixture = await render(FieldHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-focused')).toBe(false);

		trigger.focus();
		await settle(fixture);
		expect(trigger.getAttribute('data-focused')).toBe('');

		trigger.blur();
		await settle(fixture);
		expect(trigger.hasAttribute('data-focused')).toBe(false);
	});
});
