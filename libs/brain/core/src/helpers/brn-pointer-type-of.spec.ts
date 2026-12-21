import { brnPointerTypeOf } from './brn-pointer-type-of';

describe('brnPointerTypeOf', () => {
	it.each(['mouse', 'touch', 'pen'] as const)('reads %s from a pointer event of that type', (pointerType) => {
		expect(brnPointerTypeOf(new PointerEvent('pointerdown', { pointerType }))).toBe(pointerType);
	});

	it.each(['', 'eraser'])(
		'reads mouse from a pointer type the platform leaves empty or invents (%j)',
		(pointerType) => {
			expect(brnPointerTypeOf(new PointerEvent('pointerdown', { pointerType }))).toBe('mouse');
		},
	);
});
