export type BrnPressPolicy = 'intentional' | 'sloppy';

export interface BrnPressPolicies {
	readonly mouse: BrnPressPolicy;
	readonly touch: BrnPressPolicy;
}
