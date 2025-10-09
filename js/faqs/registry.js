import { GENERAL_FAQS } from './general.js';
import { EMBEDDED_FAQS } from './embedded.js';
import { PCB_FAQS } from './pcb.js';

export function getFaqsFor(topicId) {
  const perTopic = {
    embedded: EMBEDDED_FAQS,
    pcb: PCB_FAQS,
  }[topicId] || [];
  return [...perTopic, ...GENERAL_FAQS];
}
