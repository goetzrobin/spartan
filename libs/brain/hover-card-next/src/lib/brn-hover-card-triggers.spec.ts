import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, isOpen, moveOver, parkRealPointer, pointer, settle, wait } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<a
			brnHoverCardTrigger
			href="#a"
			id="ada"
			[handle]="handle"
			[payload]="'Ada'"
			[delay]="adaDelay()"
			[closeDelay]="30"
			data-testid="ada"
		>
			Ada
		</a>
		<a
			brnHoverCardTrigger
			href="#b"
			id="bo"
			[handle]="handle"
			[payload]="'Bo'"
			[delay]="boDelay()"
			[closeDelay]="30"
			data-testid="bo"
		>
			Bo
		</a>
		<a brnHoverCardTrigger href="#c" id="cy" [handle]="handle" [payload]="'Cy'" data-testid="cy">Cy</a>
		<div brnHoverCard [handle]="handle" [keepMounted]="keep()" (openChange)="changes.push($event)">
			<div
				brnHoverCardContent
				*brnHoverCardPortal="let card; handle: handle"
				[class.slow-exit]="slow()"
				data-testid="content"
			>
				{{ card.payload }}
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly handle = createBrnHoverCardHandle<string>();
	public readonly adaDelay = signal(0);
	public readonly boDelay = signal(2000);
	public readonly keep = signal(false);
	public readonly slow = signal(false);
	public readonly changes: boolean[] = [];
}

const css = `
	.slow-exit[data-ending-style] { animation: brn-card-slow-exit 300ms linear forwards !important; }
	@keyframes brn-card-slow-exit { from { opacity: 1; } to { opacity: 0.01; } }
`;

const shown = () => find('content')?.textContent.trim() ?? null;

describe('BrnHoverCard with several triggers', () => {
	beforeEach(parkRealPointer);

	let fixture: ComponentFixture<Host>;
	let bystander: MutationObserver;
	let bystanderChanges = 0;
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		bystanderChanges = 0;
		bystander = new MutationObserver((records) => {
			bystanderChanges += records.length;
		});
		bystander.observe(get('cy'), { attributes: true, childList: true, subtree: true });
	});

	afterEach(() => {
		bystander.disconnect();
		fixture.destroy();
	});

	async function hover(id: string, ms = 20): Promise<void> {
		pointer('pointerenter', get(id));
		await settle(fixture, ms);
	}

	async function leaveForThePage(id: string, ms = 60): Promise<void> {
		pointer('pointerleave', get(id), get('after'));
		moveOver(document);
		await settle(fixture, ms);
	}

	function unchangedBystander(): boolean {
		bystanderChanges += bystander.takeRecords().length;
		return bystanderChanges === 0;
	}

	it('moves to another trigger at once on hover, whatever its delay [pc-32]', async () => {
		await hover('ada');
		expect(shown()).toBe('Ada');
		pointer('pointerleave', get('ada'), get('bo'));
		await hover('bo');
		expect(shown()).toBe('Bo');
		expect(get('bo').hasAttribute('data-popup-open')).toBe(true);
		expect(get('ada').hasAttribute('data-popup-open')).toBe(false);
	});

	it('moves to a trigger the pointer reaches across the page before the close delay ends', async () => {
		await hover('ada');
		pointer('pointerleave', get('ada'), get('after'));
		moveOver(document);
		await wait(5);
		await hover('bo');
		expect(shown()).toBe('Bo');
		await settle(fixture, 60);
		expect(shown()).toBe('Bo');
	});

	it('moves to another trigger at once on keyboard focus, whatever its delay [pc-34]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(shown()).toBe('Ada');
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('bo'));
		expect(shown()).toBe('Bo');
		await settle(fixture, 80);
		expect(shown()).toBe('Bo');
	});

	it('opens from any trigger on keyboard focus and marks only that one [pc-88]', async () => {
		fixture.componentInstance.boDelay.set(0);
		await settle(fixture);
		get('before').focus();
		for (const id of ['ada', 'bo']) {
			await userEvent.keyboard('{Tab}');
			await settle(fixture, 20);
			expect(shown()).toBe(id === 'ada' ? 'Ada' : 'Bo');
			expect(['ada', 'bo', 'cy'].filter((other) => get(other).hasAttribute('data-popup-open'))).toEqual([id]);
		}
		get('after').focus();
		await settle(fixture, 80);
		expect(find('content')).toBeNull();
		expect(['ada', 'bo', 'cy'].filter((other) => get(other).hasAttribute('data-popup-open'))).toEqual([]);
	});

	it('opens again from another trigger on focus after Escape [pc-33]', async () => {
		fixture.componentInstance.boDelay.set(0);
		await settle(fixture);
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(shown()).toBe('Bo');
	});

	it('keeps the same card element when it moves to another trigger [pc-92]', async () => {
		await hover('ada');
		const card = get('content');
		pointer('pointerleave', get('ada'), get('bo'));
		await hover('bo');
		expect(get('content')).toBe(card);
		expect(shown()).toBe('Bo');
	});

	it('opens for trigger B at once when the pointer reaches it while the card closes from A [pc-39]', async () => {
		fixture.componentInstance.slow.set(true);
		await settle(fixture);
		await hover('ada');
		await leaveForThePage('ada');
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		await hover('bo');
		expect(shown()).toBe('Bo');
		expect(isOpen('content')).toBe(true);
	});

	it('waits for trigger B its own delay once the close from A has finished [pc-40]', async () => {
		fixture.componentInstance.slow.set(true);
		fixture.componentInstance.keep.set(true);
		fixture.componentInstance.boDelay.set(250);
		await settle(fixture);
		await hover('ada');
		await leaveForThePage('ada', 450);
		expect(get('content').hasAttribute('data-ending-style')).toBe(false);
		expect(get('content').hasAttribute('data-closed')).toBe(true);
		await hover('bo', 100);
		expect(get('content').hasAttribute('data-closed')).toBe(true);
		await settle(fixture, 250);
		expect(isOpen('content')).toBe(true);
		expect(shown()).toBe('Bo');
	});

	it('waits for the delay again on the next hover after a reopen during the close and a full close [pc-42]', async () => {
		fixture.componentInstance.slow.set(true);
		fixture.componentInstance.keep.set(true);
		fixture.componentInstance.adaDelay.set(250);
		await settle(fixture);
		await hover('ada', 300);
		await leaveForThePage('ada');
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		await hover('ada');
		expect(isOpen('content')).toBe(true);
		await leaveForThePage('ada', 450);
		expect(get('content').hasAttribute('data-closed')).toBe(true);
		expect(get('content').hasAttribute('data-ending-style')).toBe(false);
		await hover('ada', 100);
		expect(get('content').hasAttribute('data-closed')).toBe(true);
		await settle(fixture, 250);
		expect(isOpen('content')).toBe(true);
	});

	it('opens after the delay when the pointer comes back during the exit animation of an Escape close [pc-16]', async () => {
		fixture.componentInstance.slow.set(true);
		fixture.componentInstance.adaDelay.set(100);
		await settle(fixture);
		await hover('ada', 150);
		expect(isOpen('content')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		pointer('pointerleave', get('ada'), get('after'));
		moveOver(document);
		await hover('ada', 30);
		expect(isOpen('content')).toBe(false);
		await settle(fixture, 150);
		expect(isOpen('content')).toBe(true);
	});

	it('asks to open once when the pointer leaves and returns before the close delay ends [pc-11]', async () => {
		await hover('ada');
		pointer('pointerleave', get('ada'), get('after'));
		moveOver(document);
		await wait(5);
		await hover('ada', 80);
		expect(isOpen('content')).toBe(true);
		expect(fixture.componentInstance.changes).toEqual([true]);
	});

	it('leaves a third trigger untouched while the handle opens, moves and closes the card [pc-28, pc-29]', async () => {
		const { handle } = fixture.componentInstance;
		for (let round = 0; round < 2; round++) {
			handle.open('ada');
			await settle(fixture);
			expect(get('ada').hasAttribute('data-popup-open')).toBe(true);
			handle.open('bo');
			await settle(fixture);
			expect(get('bo').hasAttribute('data-popup-open')).toBe(true);
			expect(get('ada').hasAttribute('data-popup-open')).toBe(false);
			handle.close();
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(get('bo').hasAttribute('data-popup-open')).toBe(false);
		}
		expect(unchangedBystander()).toBe(true);
	});

	it('leaves a third trigger untouched while focus opens and closes the card [pc-30]', async () => {
		for (let round = 0; round < 2; round++) {
			get('before').focus();
			await userEvent.keyboard('{Tab}');
			await settle(fixture, 20);
			expect(get('ada').hasAttribute('data-popup-open')).toBe(true);
			get('ada').blur();
			await settle(fixture, 80);
			expect(find('content')).toBeNull();
			expect(get('ada').hasAttribute('data-popup-open')).toBe(false);
		}
		expect(unchangedBystander()).toBe(true);
	});

	it('leaves a third trigger untouched while hover opens, moves and closes the card [pc-31]', async () => {
		await hover('ada');
		expect(get('ada').hasAttribute('data-popup-open')).toBe(true);
		pointer('pointerleave', get('ada'), get('bo'));
		await hover('bo');
		expect(get('bo').hasAttribute('data-popup-open')).toBe(true);
		await leaveForThePage('bo', 80);
		expect(find('content')).toBeNull();
		expect(get('bo').hasAttribute('data-popup-open')).toBe(false);
		expect(unchangedBystander()).toBe(true);
	});
});
