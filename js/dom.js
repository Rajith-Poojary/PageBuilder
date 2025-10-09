export const $ = (sel, root=document) => root.querySelector(sel);
export const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

export function clearList(ul){ ul.innerHTML=''; ul.style.display='none'; }
export function addErr(ul,msg){ ul.style.display='block'; const li=document.createElement('li'); li.textContent=msg; ul.appendChild(li); }

export function setFieldErr(id,msg){
  const el = document.getElementById(id);
  if(el){ el.classList.add('invalid'); }
  const d = document.querySelector(`.err[data-for="${id}"]`);
  if(d){ d.textContent = msg; }
}
export function clearFieldErrs(){
  $$('.invalid').forEach(e=>e.classList.remove('invalid'));
  $$('.err').forEach(e=>e.textContent='');
  const typeErr = $('#typeErr'); if(typeErr){ clearList(typeErr); }
  const pe = $('#paidEligErr'); if(pe){ clearList(pe); }
  const pde = $('#paidDomainErr'); if(pde){ clearList(pde); }
}

export function toTitleCase(str){
  return str.split(' ').map(w=>w ? w[0].toUpperCase()+w.slice(1).toLowerCase() : w).join(' ');
}
