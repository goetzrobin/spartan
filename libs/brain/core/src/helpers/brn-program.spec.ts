import { ChangeDetectionStrategy, Component, Directive, Injectable, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type BrnProgram, brnProgram } from './brn-program';
import { type BrnProgramConfig, provideBrnProgramConfig } from './brn-program-config';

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

	it('steps the next send after an update that threw', () => {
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

	describe('when a command throws', () => {
		interface Step {
			readonly name: string;
			readonly throws?: readonly string[];
			readonly sends?: readonly Step[];
			readonly disposes?: boolean;
			readonly update?: 'throws';
		}

		function start() {
			const order: string[] = [];
			const errors: Error[] = [];
			const fail = (what: string): never => {
				const error = new Error(what);
				errors.push(error);
				throw error;
			};
			const box: { program: BrnProgram<readonly string[], Step, string> | null } = { program: null };
			const program = brnProgram<readonly string[], Step, () => void, string>({
				initial: [],
				update: (state, event) => {
					if (event.update === 'throws') fail(`update of ${event.name}`);
					return {
						state: [...state, event.name],
						commands: [
							() => {
								order.push(`first of ${event.name}`);
								for (const sent of event.sends ?? []) box.program?.send(sent);
								if (event.disposes) box.program?.dispose();
								if (event.throws?.includes('first')) fail(`first of ${event.name}`);
							},
							() => {
								order.push(`second of ${event.name}`);
								if (event.throws?.includes('second')) fail(`second of ${event.name}`);
							},
						],
						result: event.name,
					};
				},
				run: (command) => {
					command();
				},
			});
			box.program = program;
			return { program, order, errors };
		}

		function thrownBy(run: () => unknown): unknown {
			try {
				run();
			} catch (error) {
				return error;
			}
			return 'nothing';
		}

		function messages(error: unknown): unknown {
			if (error instanceof AggregateError) return error.errors.map((each: Error) => each.message);
			return error instanceof Error ? error.message : error;
		}

		it('skips the later commands of the step, keeps the state and throws the error itself', () => {
			TestBed.runInInjectionContext(() => {
				const { program, order, errors } = start();
				const error = thrownBy(() => program.send({ name: 'a', throws: ['first'] }));
				expect(messages(error)).toBe('first of a');
				expect(error).toBe(errors[0]);
				expect(order).toEqual(['first of a']);
				expect(program.state()).toEqual(['a']);
			});
		});

		it('steps the events that were queued, the one the throwing command sent too', () => {
			TestBed.runInInjectionContext(() => {
				const { program, order } = start();
				const event: Step = { name: 'a', throws: ['first'], sends: [{ name: 'b' }, { name: 'c' }] };
				expect(messages(thrownBy(() => program.send(event)))).toBe('first of a');
				expect(program.state()).toEqual(['a', 'b', 'c']);
				expect(order).toEqual(['first of a', 'first of b', 'second of b', 'first of c', 'second of c']);
			});
		});

		it('throws the error of a queued event by itself and steps the events behind it', () => {
			TestBed.runInInjectionContext(() => {
				const { program, order } = start();
				const queued: readonly Step[] = [{ name: 'b', throws: ['first'] }, { name: 'c' }];
				expect(messages(thrownBy(() => program.send({ name: 'a', sends: queued })))).toBe('first of b');
				expect(order).toEqual(['first of a', 'second of a', 'first of b', 'first of c', 'second of c']);
			});
		});

		it('throws several errors as one AggregateError, in the order they were thrown', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				const queued: readonly Step[] = [{ name: 'b' }, { name: 'c', throws: ['second'] }];
				const error = thrownBy(() => program.send({ name: 'a', throws: ['first'], sends: queued }));
				expect(error).toBeInstanceOf(AggregateError);
				expect(messages(error)).toEqual(['first of a', 'second of c']);
			});
		});

		it('keeps no error for the next send', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				expect(messages(thrownBy(() => program.send({ name: 'a', throws: ['first'] })))).toBe('first of a');
				expect(program.send({ name: 'b' })).toEqual({ kind: 'stepped', result: 'b' });
				expect(messages(thrownBy(() => program.send({ name: 'c', throws: ['second'] })))).toBe('second of c');
			});
		});

		it('drops the queue when the throwing step disposes it, and still throws', () => {
			TestBed.runInInjectionContext(() => {
				const { program, order } = start();
				const event: Step = { name: 'a', throws: ['first'], sends: [{ name: 'b' }], disposes: true };
				expect(messages(thrownBy(() => program.send(event)))).toBe('first of a');
				expect(order).toEqual(['first of a']);
				expect(program.state()).toEqual(['a']);
			});
		});

		it('still throws an earlier error when a queued event disposes it', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				const queued: readonly Step[] = [{ name: 'b', disposes: true }, { name: 'c' }];
				expect(messages(thrownBy(() => program.send({ name: 'a', throws: ['second'], sends: queued })))).toBe(
					'second of a',
				);
				expect(program.state()).toEqual(['a', 'b']);
			});
		});

		it('steps the events after a queued one whose update throws, which leaves the state as it was', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				const queued: readonly Step[] = [{ name: 'b', update: 'throws' }, { name: 'c' }];
				const error = thrownBy(() => program.send({ name: 'a', throws: ['second'], sends: queued }));
				expect(messages(error)).toEqual(['second of a', 'update of b']);
				expect(program.state()).toEqual(['a', 'c']);
				expect(program.send({ name: 'd' })).toEqual({ kind: 'stepped', result: 'd' });
				expect(program.state()).toEqual(['a', 'c', 'd']);
			});
		});

		it('throws the errors of several queued updates as one AggregateError, in order', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				const queued: readonly Step[] = [
					{ name: 'b', update: 'throws' },
					{ name: 'c', throws: ['first'] },
					{ name: 'd', update: 'throws' },
				];
				const error = thrownBy(() => program.send({ name: 'a', sends: queued }));
				expect(error).toBeInstanceOf(AggregateError);
				expect(messages(error)).toEqual(['update of b', 'first of c', 'update of d']);
			});
		});

		it.each([[[0]], [[2]], [[0, 1]], [[1, 3]], [[0, 1, 2, 3]]])(
			'ends in the state of the other events alone when the updates at %j throw',
			(throwing) => {
				TestBed.runInInjectionContext(() => {
					const queued = ['b', 'c', 'd', 'e'].map((name, index): Step =>
						throwing.includes(index) ? { name, update: 'throws' } : { name },
					);
					const some = start();
					expect(thrownBy(() => some.program.send({ name: 'a', sends: queued }))).toBeInstanceOf(Error);
					const others = start();
					others.program.send({ name: 'a', sends: queued.filter((each) => each.update === undefined) });
					expect(some.program.state()).toEqual(others.program.state());
					expect(some.order).toEqual(others.order);
				});
			},
		);

		it('throws the error of a queued update by itself when nothing else threw', () => {
			TestBed.runInInjectionContext(() => {
				const { program } = start();
				const queued: readonly Step[] = [{ name: 'b', update: 'throws' }, { name: 'c' }];
				expect(messages(thrownBy(() => program.send({ name: 'a', sends: queued })))).toBe('update of b');
				expect(program.state()).toEqual(['a', 'c']);
			});
		});

		it('steps the events that the first update sent before it threw, and throws its error first', () => {
			TestBed.runInInjectionContext(() => {
				const box: { program: BrnProgram<readonly string[], string, null> | null } = { program: null };
				const sent: unknown[] = [];
				const program = brnProgram<readonly string[], string, string, null>({
					initial: [],
					update: (state, event) => {
						if (event === 'a') {
							sent.push(box.program?.send('b'), box.program?.send('c'));
							throw new Error('update of a');
						}
						return { state: [...state, event], commands: [event], result: null };
					},
					run: (command) => {
						if (command === 'b') throw new Error('command of b');
					},
				});
				box.program = program;
				expect(messages(thrownBy(() => program.send('a')))).toEqual(['update of a', 'command of b']);
				expect(sent).toEqual([{ kind: 'queued' }, { kind: 'queued' }]);
				expect(program.state()).toEqual(['b', 'c']);
			});
		});

		it('throws undefined when a command throws undefined', () => {
			TestBed.runInInjectionContext(() => {
				const program = brnProgram<number, number, number, number>({
					initial: 0,
					update: (state, event) => ({ state: state + event, commands: [event], result: event }),
					run: () => {
						throw undefined;
					},
				});
				expect(thrownBy(() => program.send(1))).toBeUndefined();
			});
		});
	});
});

describe('brnProgram, events that keep causing events', () => {
	const DEFAULT_ROUNDS = 10_000;

	type Answer = (event: number) => readonly number[];

	interface Answering {
		readonly program: BrnProgram<number, number, null>;
		readonly stepped: number[];
	}

	function answering(answer: Answer): Answering {
		const stepped: number[] = [];
		const program = brnProgram<number, number, number, null>({
			initial: 0,
			update: (state, event) => ({ state: state + 1, commands: [event], result: null }),
			run: (event) => {
				stepped.push(event);
				for (const next of answer(event)) program.send(next);
			},
		});
		return { program, stepped };
	}

	function answeringWithLimits(limits: Partial<BrnProgramConfig>, answer: Answer): Answering {
		TestBed.configureTestingModule({ providers: [provideBrnProgramConfig(limits)] });
		return TestBed.runInInjectionContext(() => answering(answer));
	}

	function thrownBy(run: () => unknown): unknown {
		try {
			run();
		} catch (error) {
			return error;
		}
		return 'nothing';
	}

	it.each([
		{
			where: 'in an injection context',
			start: (answer: Answer) => TestBed.runInInjectionContext(() => answering(answer)),
		},
		{ where: 'outside of one', start: answering },
	])('stops after 10,000 rounds without a setting, $where', ({ start }) => {
		const { program, stepped } = start((event) => [event + 1]);
		expect(thrownBy(() => program.send(0))).toMatchObject({ name: 'BrnProgramLoopError' });
		expect(stepped).toHaveLength(DEFAULT_ROUNDS + 1);
		expect(program.state()).toBe(DEFAULT_ROUNDS + 1);
	});

	it('stops after the rounds the app set, with an error that names the setting', () => {
		const { program, stepped } = answeringWithLimits({ roundLimit: 5 }, (event) => [event + 1]);
		const error = thrownBy(() => program.send(0));
		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toMatch(
			/^BrnProgramLoopError: .* after 5 rounds .* Fix: .*`roundLimit`.*`provideBrnProgramConfig`/,
		);
		expect(stepped).toEqual([0, 1, 2, 3, 4, 5]);
	});

	it('steps an event that needs every round it may have', () => {
		const { program, stepped } = answeringWithLimits({ roundLimit: 5 }, (event) => (event < 5 ? [event + 1] : []));
		expect(program.send(0)).toEqual({ kind: 'stepped', result: null });
		expect(stepped).toEqual([0, 1, 2, 3, 4, 5]);
	});

	it('counts many events sent in one step as one round', () => {
		const { program, stepped } = answeringWithLimits({ roundLimit: 1 }, (event) =>
			event === 0 ? Array.from({ length: 500 }, () => 1) : [],
		);
		expect(program.send(0)).toEqual({ kind: 'stepped', result: null });
		expect(stepped).toHaveLength(501);
	});

	it('counts the rounds of the next event from the start after a loop', () => {
		const { program, stepped } = answeringWithLimits({ roundLimit: 5 }, (event) =>
			event < 0 ? [event] : event < 4 ? [event + 1] : [],
		);
		expect(thrownBy(() => program.send(-1))).toMatchObject({ name: 'BrnProgramLoopError' });
		stepped.length = 0;
		expect(program.send(0)).toEqual({ kind: 'stepped', result: null });
		expect(stepped).toEqual([0, 1, 2, 3, 4]);
	});

	it('throws the loop together with the errors of the commands, those first', () => {
		const failure = new Error('first of all');
		const { program } = answeringWithLimits({ roundLimit: 5 }, (event) => {
			program.send(event + 1);
			if (event === 0) throw failure;
			return [];
		});
		const error = thrownBy(() => program.send(0));
		if (!(error instanceof AggregateError)) throw new Error('not one error for both');
		expect(error.errors).toEqual([failure, expect.objectContaining({ name: 'BrnProgramLoopError' })]);
	});

	it('stops a loop in which every event sends two after 100,000 events, long before its rounds are used up', () => {
		const { program, stepped } = answering(() => [0, 0]);
		const error = thrownBy(() => program.send(0));
		expect(String(error)).toMatch(
			/^BrnProgramLoopError: .* after it handled 100000 events for one event.* Fix: .*`eventLimit`.*`provideBrnProgramConfig`/,
		);
		expect(stepped).toHaveLength(100_000);
	});

	it('handles as many events as the app set, over all rounds, the first one included', () => {
		const answer: Answer = (event) => (event < 2 ? [event + 1, event + 1] : []);
		const enough = answeringWithLimits({ eventLimit: 7 }, answer);
		expect(enough.program.send(0)).toEqual({ kind: 'stepped', result: null });
		expect(enough.stepped).toEqual([0, 1, 1, 2, 2, 2, 2]);
		TestBed.resetTestingModule();
		const short = answeringWithLimits({ eventLimit: 6 }, answer);
		expect(String(thrownBy(() => short.program.send(0)))).toMatch(/ after it handled 6 events /);
		expect(short.stepped).toEqual([0, 1, 1, 2, 2, 2]);
	});

	it('stops a loop in which every event sends twenty at the event limit, without moving the waiting events each time', () => {
		const { program, stepped } = answering(() => Array.from({ length: 20 }, () => 0));
		const start = performance.now();
		expect(thrownBy(() => program.send(0))).toMatchObject({ name: 'BrnProgramLoopError' });
		expect(stepped).toHaveLength(100_000);
		expect(performance.now() - start).toBeLessThan(5_000);
	});

	it.each([{ roundLimit: 1 }, { eventLimit: 2 }])(
		'does not call it a loop when the last event it may handle disposes the program, %o',
		(limits) => {
			const { program, stepped } = answeringWithLimits(limits, (event) => {
				if (event === 0) return [1];
				program.send(2);
				program.dispose();
				return [];
			});
			expect(program.send(0)).toEqual({ kind: 'stepped', result: null });
			expect(stepped).toEqual([0, 1]);
		},
	);

	it('takes the setting of the component around it for a directive, and that of the app for a root service', () => {
		@Injectable({ providedIn: 'root' })
		class RootProgram {
			public readonly looping = answering((event) => [event + 1]);
		}

		@Directive({ selector: '[brnTestLooping]' })
		class Looping {
			public readonly looping = answering((event) => [event + 1]);
			public readonly root = inject(RootProgram);
		}

		@Component({
			imports: [Looping],
			providers: [provideBrnProgramConfig({ roundLimit: 3 })],
			changeDetection: ChangeDetectionStrategy.OnPush,
			template: '<div brnTestLooping></div>',
		})
		class Host {
			public readonly child = viewChild.required(Looping);
		}

		TestBed.configureTestingModule({ providers: [provideBrnProgramConfig({ roundLimit: 7 })] });
		const fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
		const { looping, root } = fixture.componentInstance.child();
		expect(String(thrownBy(() => looping.program.send(0)))).toMatch(/ after 3 rounds /);
		expect(String(thrownBy(() => root.looping.program.send(0)))).toMatch(/ after 7 rounds /);
	});

	it.each(
		(['roundLimit', 'eventLimit'] as const).flatMap((limit) =>
			[0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY].map((value) => ({ limit, value })),
		),
	)('refuses $value as $limit', ({ limit, value }) => {
		const error = thrownBy(() => provideBrnProgramConfig({ [limit]: value }));
		expect(error).toBeInstanceOf(RangeError);
		expect(String(error)).toMatch(new RegExp(`${limit} must be a whole number.*Fix: `));
	});
});
