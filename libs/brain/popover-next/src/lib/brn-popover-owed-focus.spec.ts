import { TestBed } from '@angular/core/testing';
import { type BrnFocusReturn, type BrnOwedFocusOwner, BrnPopoverOwedFocus } from './brn-popover-owed-focus';

function button(): HTMLButtonElement {
	return document.body.appendChild(document.createElement('button'));
}

const waiting: BrnFocusReturn = {
	to: { kind: 'before-open', trigger: null, seenTrigger: null },
	popup: null,
	when: 'always',
	ring: 'browser',
};

function owner(target: HTMLElement): BrnOwedFocusOwner {
	return { openers: () => [null, document.createElement('button'), target] };
}

function holdFrames(): () => void {
	const held: FrameRequestCallback[] = [];
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => held.push(callback));
	vi.stubGlobal('cancelAnimationFrame', (id: number) => held.splice(id - 1, 1, () => undefined));
	return () => {
		for (const callback of held.splice(0).reverse()) callback(performance.now());
	};
}

describe('BrnPopoverOwedFocus', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.body.replaceChildren();
	});

	it('returns the focus at once where the browser has no frames', () => {
		const target = button();
		vi.stubGlobal('requestAnimationFrame', undefined);
		TestBed.inject(BrnPopoverOwedFocus).owe(owner(target), { ...waiting, when: 'lost' });
		expect(document.activeElement).toBe(target);
	});

	it('gives the focus to the return that was owed last, whatever the order of the frames', () => {
		const [first, last] = [button(), button()];
		const runFramesNewestFirst = holdFrames();
		const owed = TestBed.inject(BrnPopoverOwedFocus);
		owed.owe(owner(first), waiting);
		owed.owe(owner(last), waiting);
		runFramesNewestFirst();
		expect(document.activeElement).toBe(last);
	});

	it('drops every return that waits when a popup has moved the focus at its opening', () => {
		const [target, field] = [button(), button()];
		const runFrames = holdFrames();
		const owed = TestBed.inject(BrnPopoverOwedFocus);
		owed.owe(owner(target), waiting);
		field.focus();
		owed.moved();
		runFrames();
		expect(document.activeElement).toBe(field);
	});
});
