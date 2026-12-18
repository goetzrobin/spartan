export interface BrnTypeaheadState {
	readonly text: string;
	readonly from: number;
	readonly match: number;
	readonly at: number;
}

export interface BrnTypeaheadStep {
	readonly state: BrnTypeaheadState;
	readonly match: number;
}
