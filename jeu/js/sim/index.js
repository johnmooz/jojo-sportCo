import { SPORTS } from '../sports.js';
import { Terr } from './terr.js';
import { Volley } from './volley.js';
import { Prison } from './prison.js';
import { Baseball } from './baseball.js';
export { DT } from './base.js';
export const creer = o => new ({ terr: Terr, volley: Volley, prison: Prison, base: Baseball })[SPORTS[o.sport].eng](o);
