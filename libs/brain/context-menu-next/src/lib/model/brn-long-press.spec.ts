import { brnInsideBox, brnIsContextMenuKey, brnLongPressMoved } from './brn-long-press';

describe('long press', () => {
	it('survives a touch that moves no more than the threshold', () => {
		expect(brnLongPressMoved({ x: 100, y: 100 }, { x: 110, y: 95 })).toBe(false);
	});

	it('is cancelled by a touch that moves past the threshold in either direction', () => {
		expect(brnLongPressMoved({ x: 100, y: 100 }, { x: 111, y: 100 })).toBe(true);
		expect(brnLongPressMoved({ x: 100, y: 100 }, { x: 100, y: 89 })).toBe(true);
	});
});

describe('context menu keys', () => {
	it('takes the ContextMenu key and Shift+F10', () => {
		expect(brnIsContextMenuKey({ key: 'ContextMenu', shiftKey: false })).toBe(true);
		expect(brnIsContextMenuKey({ key: 'F10', shiftKey: true })).toBe(true);
		expect(brnIsContextMenuKey({ key: 'F10', shiftKey: false })).toBe(false);
		expect(brnIsContextMenuKey({ key: 'Enter', shiftKey: true })).toBe(false);
	});
});

describe('brnInsideBox', () => {
	it('holds points on and inside the edges only', () => {
		const box = { left: 10, top: 10, right: 50, bottom: 30 };
		expect(brnInsideBox({ x: 10, y: 30 }, box)).toBe(true);
		expect(brnInsideBox({ x: 30, y: 20 }, box)).toBe(true);
		expect(brnInsideBox({ x: 51, y: 20 }, box)).toBe(false);
		expect(brnInsideBox({ x: 30, y: 9 }, box)).toBe(false);
	});
});
