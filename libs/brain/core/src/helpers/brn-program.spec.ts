import { TestBed } from '@angular/core/testing';
import { brnProgram } from './brn-program';

type Event = { readonly type: 'add'; readonly amount: number };
type Command = { readonly type: 'log'; readonly total: number };

describe('brnProgram', () => {
	it('applies the step, runs its commands after the state is set, and returns them', () => {
		TestBed.runInInjectionContext(() => {
			const seen: number[] = [];
			const program = brnProgram<number, Event, Command>({
				initial: 1,
				update: (state, event) => ({
					state: state + event.amount,
					commands: [{ type: 'log', total: state + event.amount }],
				}),
				run: () => seen.push(program.state()),
			});
			expect(program.state()).toBe(1);
			expect(program.send({ type: 'add', amount: 2 })).toEqual([{ type: 'log', total: 3 }]);
			expect(program.state()).toBe(3);
			expect(seen).toEqual([3]);
		});
	});
});
