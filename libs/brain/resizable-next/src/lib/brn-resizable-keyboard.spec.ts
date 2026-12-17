import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnResizableImports } from '../index';
import { expectClose, handle, handles, press, settle, sizes } from './brn-resizable-testing.test';

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group
			[orientation]="orientation()"
			[disabled]="disabled()"
			style="width: 1000px; height: 400px"
			(layoutChange)="changes.push($event)"
		>
			<brn-resizable-panel id="left" defaultSize="30%" minSize="5%" [collapsible]="collapsible()" />
			<brn-resizable-handle />
			<brn-resizable-panel id="right" minSize="5%" />
		</brn-resizable-group>
	`,
})
class TwoPanels {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly disabled = signal(false);
	public readonly collapsible = signal(false);
	public readonly changes: (readonly number[])[] = [];
}

@Component({
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group style="width: 1000px; height: 400px">
			<brn-resizable-panel />
			<brn-resizable-handle />
			<brn-resizable-panel />
			<brn-resizable-handle />
			<brn-resizable-panel />
		</brn-resizable-group>
	`,
})
class ThreePanels {}

function aria(element: HTMLElement): Record<string, string | null> {
	return {
		'aria-controls': element.getAttribute('aria-controls'),
		'aria-valuemax': element.getAttribute('aria-valuemax'),
		'aria-valuemin': element.getAttribute('aria-valuemin'),
		'aria-valuenow': element.getAttribute('aria-valuenow'),
	};
}

async function setup(configure: (host: TwoPanels) => void = () => undefined) {
	const fixture = TestBed.createComponent(TwoPanels);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance, separator: handle() };
}

describe('keyboard interactions: window splitter api', () => {
	it('horizontal: arrow keys [rrp-19, rrp-api-19, rrp-api-20]', async () => {
		const { fixture, separator, host } = await setup();
		expect(sizes()).toEqual([30, 70]);
		expect(aria(separator)).toEqual({
			'aria-controls': 'left',
			'aria-valuemax': '95',
			'aria-valuemin': '5',
			'aria-valuenow': '30',
		});
		expect(separator.getAttribute('role')).toBe('separator');
		expect(separator.getAttribute('tabindex')).toBe('0');
		expect(separator.getAttribute('aria-orientation')).toBe('vertical');

		press(separator, 'ArrowLeft');
		await settle(fixture);
		expect(sizes()).toEqual([25, 75]);
		expect(separator.getAttribute('aria-valuenow')).toBe('25');

		press(separator, 'ArrowRight');
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);

		const count = host.changes.length;
		press(separator, 'ArrowUp');
		press(separator, 'ArrowDown');
		await settle(fixture);
		expect(host.changes.length).toBe(count);
	});

	it('vertical: arrow keys [rrp-20]', async () => {
		const { fixture, separator, host } = await setup((host) => host.orientation.set('vertical'));
		expect(separator.getAttribute('aria-orientation')).toBe('horizontal');
		expect(sizes()).toEqual([30, 70]);

		press(separator, 'ArrowUp');
		await settle(fixture);
		expect(sizes()).toEqual([25, 75]);

		press(separator, 'ArrowDown');
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);

		const count = host.changes.length;
		press(separator, 'ArrowLeft');
		press(separator, 'ArrowRight');
		await settle(fixture);
		expect(host.changes.length).toBe(count);
	});

	it('enter key and collapsible panel [rrp-21]', async () => {
		const { fixture, separator } = await setup((host) => host.collapsible.set(true));
		expect(separator.getAttribute('aria-valuemin')).toBe('0');

		press(separator, 'Enter');
		await settle(fixture);
		expect(sizes()).toEqual([0, 100]);

		press(separator, 'Enter');
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
	});

	it('enter key and non-collapsible panel [rrp-22]', async () => {
		const { fixture, separator, host } = await setup();
		const count = host.changes.length;
		press(separator, 'Enter');
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
		expect(host.changes.length).toBe(count);
	});

	it('home and end keys [rrp-23]', async () => {
		const { fixture, separator } = await setup();
		press(separator, 'Home');
		await settle(fixture);
		expect(sizes()).toEqual([5, 95]);

		press(separator, 'End');
		await settle(fixture);
		expect(sizes()).toEqual([95, 5]);
	});

	it('f6 key cycles through separators [rrp-24]', async () => {
		const fixture = TestBed.createComponent(ThreePanels);
		await settle(fixture);
		const [first, second] = handles();
		if (first === undefined || second === undefined) throw new Error('missing handles');

		first.focus();
		press(first, 'F6');
		expect(document.activeElement).toBe(second);
		press(second, 'F6');
		expect(document.activeElement).toBe(first);
		press(first, 'F6', true);
		expect(document.activeElement).toBe(second);
		press(second, 'F6', true);
		expect(document.activeElement).toBe(first);
	});

	it('should respect when parent Group has been disabled [rrp-25, rrp-api-3]', async () => {
		const { fixture, separator, host } = await setup((host) => host.disabled.set(true));
		const count = host.changes.length;
		for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter']) press(separator, key);
		await settle(fixture);
		expect(sizes()).toEqual([30, 70]);
		expect(host.changes.length).toBe(count);
		expect(separator.getAttribute('aria-disabled')).toBe('true');
	});

	it('mirrors arrow keys under right to left', async () => {
		const { fixture, separator } = await setup();
		document.documentElement.dir = 'rtl';
		press(separator, 'ArrowLeft');
		await settle(fixture);
		document.documentElement.dir = '';
		expectClose(sizes(), [35, 65]);
	});
});
