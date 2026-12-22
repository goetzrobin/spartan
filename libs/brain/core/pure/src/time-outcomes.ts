export interface BrnTimeOutcomes {
	readonly 'after-frame': 'completed' | 'refused';
	readonly 'after-delay': 'completed';
	readonly 'after-animations': 'completed' | 'interrupted';
}
