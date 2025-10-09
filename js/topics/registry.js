import { topic as embedded } from './embedded.js';
import { topic as pcb } from './pcb.js';

// Add new topics by creating <topicId>.js exporting {id,label,liveProject} and pushing here.
export const TOPICS = [embedded, pcb];
