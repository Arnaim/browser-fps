// Adaptive resolution changes only rendering scale, never the game simulation.
export function adaptiveScale(current:number,fps:number){if(!Number.isFinite(fps)||fps<=0)return current;if(fps<27)return Math.max(.5,current-.125);if(fps>55)return Math.min(1,current+.125);return current;}
