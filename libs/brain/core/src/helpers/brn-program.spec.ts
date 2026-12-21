import { TestBed } from '@angular/core/testing';
import { type BrnProgram, brnProgram } from './brn-program';

type Event = { readonly type: 'add'; readonly amount: number };
type Command = { readonly type: 'log'; readonly total: number };

describe('brnProgram', () => {
	it('applies the step, runs its commands after the state is set, and returns its result', () => {
		TestBed.runInInjectionContext(() => {
			const seen: number[] = [];
			const program = brnProgram<number, Event, Command, string>({
				initial: 1,
				update: (state, event) => ({
					state: state + event.amount,
					commands: [{ type: 'log', total: state + event.amount }],
					result: 'added',
				}),
				run: () => seen.push(program.state()),
			});
			expect(program.state()).toBe(1);
			expect(program.send({ type: 'add', amount: 2 })).toEqual({ kind: 'stepped', result: 'added' });
			expect(program.state()).toBe(3);
			expect(seen).toEqual([3]);
		});
	});

	it('queues an event sent while a command runs and steps it after the current step', () => {
		TestBed.runInInjectionContext(() => {
			const order: string[] = [];
			const outcomes: unknown[] = [];
			const box: { program: BrnProgram<number, Event, number> | null } = { program: null };
			const program = brnProgram<number, Event, Command, number>({
				initial: 0,
				update: (state, event) => {
					order.push(`update ${event.amount} at ${state}`);
					return {
						state: state + event.amount,
						commands: [{ type: 'log', total: state + event.amount }],
						result: state,
					};
				},
				run: (command) => {
					order.push(`run ${command.total}`);
					if (command.total === 1) outcomes.push(box.program?.send({ type: 'add', amount: 10 }));
				},
			});
			box.program = program;
			expect(program.send({ type: 'add', amount: 1 })).toEqual({ kind: 'stepped', result: 0 });
			expect(outcomes).toEqual([{ kind: 'queued' }]);
			expect(order).toEqual(['update 1 at 0', 'run 1', 'update 10 at 1', 'run 11']);
			expect(program.state()).toBe(11);
		});
	});

	it('drops the queue when a step throws, so the next send steps again', () => {
		TestBed.runInInjectionContext(() => {
			const program = brnProgram<number, Event, Command, number>({
				initial: 0,
				update: (state, event) => {
					if (event.amount < 0) throw new Error('negative');
					return { state: state + event.amount, commands: [], result: state };
				},
				run: () => undefined,
			});
			expect(() => program.send({ type: 'add', amount: -1 })).toThrow('negative');
			expect(program.send({ type: 'add', amount: 2 })).toEqual({ kind: 'stepped', result: 0 });
		});
	});

	it('drops every event sent after dispose, without stepping or running commands, and reports it disposed', () => {
		TestBed.runInInjectionContext(() => {
			const seen: number[] = [];
			const program = brnProgram<number, Event, Command, number>({
				initial: 0,
				update: (state, event) => ({
					state: state + event.amount,
					commands: [{ type: 'log', total: state + event.amount }],
					result: state,
				}),
				run: (command) => seen.push(command.total),
			});
			program.send({ type: 'add', amount: 1 });
			expect(program.disposed()).toBe(false);
			program.dispose();
			expect(program.disposed()).toBe(true);
			expect(program.send({ type: 'add', amount: 5 })).toEqual({ kind: 'disposed' });
			expect(program.state()).toBe(1);
			expect(seen).toEqual([1]);
		});
	});

	it('finishes the step that disposes it, runs the later commands of that step, and drops what they send', () => {
		TestBed.runInInjectionContext(() => {
			const order: string[] = [];
			const box: { program: BrnProgram<number, Event, number> | null } = { program: null };
			const program = brnProgram<number, Event, Command, number>({
				initial: 0,
				update: (state, event) => ({
					state: state + event.amount,
					commands: [
						{ type: 'log', total: -1 },
						{ type: 'log', total: state + event.amount },
					],
					result: state,
				}),
				run: (command) => {
					order.push(`run ${command.total}`);
					if (command.total !== -1) return;
					box.program?.dispose();
					order.push(`queued ${box.program?.send({ type: 'add', amount: 10 }).kind}`);
				},
			});
			box.program = program;
			expect(program.send({ type: 'add', amount: 1 })).toEqual({ kind: 'stepped', result: 0 });
			expect(order).toEqual(['run -1', 'queued disposed', 'run 1']);
			expect(program.state()).toBe(1);
		});
	});

	it('drops an event queued before a later command of the same step disposes it', () => {
		TestBed.runInInjectionContext(() => {
			const box: { program: BrnProgram<number, Event, number> | null } = { program: null };
			const program = brnProgram<number, Event, Command, number>({
				initial: 0,
				update: (state, event) => ({
					state: state + event.amount,
					commands:
						event.amount === 1
							? [
									{ type: 'log', total: 0 },
									{ type: 'log', total: -1 },
								]
							: [],
					result: state,
				}),
				run: (command) => {
					if (command.total === 0) box.program?.send({ type: 'add', amount: 10 });
					else box.program?.dispose();
				},
			});
			box.program = program;
			expect(program.send({ type: 'add', amount: 1 })).toEqual({ kind: 'stepped', result: 0 });
			expect(program.state()).toBe(1);
		});
	});
});
