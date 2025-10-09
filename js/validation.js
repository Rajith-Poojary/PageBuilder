import { setFieldErr } from './dom.js';

export function validateEmail(id){
  const email = document.getElementById(id).value.trim();
  if(!email || !/.+@.+\..+/.test(email)){ setFieldErr(id, 'Enter a valid email.'); return false; }
  return true;
}
export function validatePhone(id){
  const phone = document.getElementById(id).value.trim();
  if(!/^[0-9]{10}$/.test(phone)){ setFieldErr(id, 'Enter a 10 digit phone number.'); return false; }
  return true;
}
export function requireValue(id, label='This field'){
  const v = document.getElementById(id).value.trim();
  if(!v){ setFieldErr(id, `${label} is required.`); return false; }
  return true;
}
