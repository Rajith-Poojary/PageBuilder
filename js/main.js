// js/main.js — live plan preview + instant success page + background PDF build (jsPDF)

// Imports
import { MONTH_FEE, planPdfUrl } from './config.js';
import { $, $$, clearList, addErr, setFieldErr, clearFieldErrs, toTitleCase } from './dom.js';
import { requireValue, validateEmail, validatePhone } from './validation.js';
import { TOPICS } from './topics/registry.js';
import { loadMonthlyPlan } from './plans/loader.js';
import { buildSummaryPDF, SUMMARY_PDF_VERSION } from './pdf/summary.js';
console.log('[PDF]', SUMMARY_PDF_VERSION);
import { getFaqsFor } from './faqs/registry.js';
// NOTE: SHEETDB_ENDPOINT is no longer used.

// Elements
const sectionA = $('#sectionA');
const sectionB = $('#sectionB');
const sectionC = $('#sectionC');
const sectionSuccess = $('#sectionSuccess');

const stipendBlock = $('#stipendBlock');
const paidBlock = $('#paidBlock');
const paidYesBlock = $('#paidYesBlock');
const paidNoBlock  = $('#paidNoBlock');

const typeErr = $('#typeErr');
const nextBtn = $('#nextBtn');
const backBtn = $('#backBtn');
const topicBackBtn = $('#topicBackBtn');
const topicNextBtn = $('#topicNextBtn');

const durationRowA = $('#durationRowA');
const durationA = $('#durationA');
const durationC = $('#durationC');
const feeTextC = $('#feeTextC');

const planWrap = $('#planWrap');
const planTableBody = $('#planTable tbody');
const liveProject = $('#liveProject');
const downloadBtn = $('#downloadBtn');

const topicsRow = $('#topicsRow');
const resumeReqNote = $('#resumeReqNote');
const summaryDownload = $('#summaryDownload');

let previousBlobUrl = null;

// --------- helpers for safe fetch (company/logo may be missing) ----------
async function fetchJSON(url){ try{ const r=await fetch(url); if(!r.ok) throw 0; return await r.json(); }catch{ return {}; } }
async function fetchBytes(url){ try{ const r=await fetch(url); if(!r.ok) throw 0; return new Uint8Array(await r.arrayBuffer()); }catch{ return null; } }

// --------- initial selects ----------
function fillYearOptions(selId){
  const sel = document.getElementById(selId);
  const curr = new Date().getFullYear();
  sel.innerHTML = '<option value="" disabled selected>Select year</option>';
  for(let i=0;i<4;i++){
    const y = curr - i;
    const opt = document.createElement('option');
    opt.value = String(y); opt.textContent = y;
    sel.appendChild(opt);
  }
}
['stipendYear','paidYear','expectedYear'].forEach(fillYearOptions);

function fillDurationStipend(){
  durationA.innerHTML = '';
  const opts = [['','Select duration'], ['3','3 months (minimum)'], ['4','4 months']];
  for(const [v,t] of opts){
    const o=document.createElement('option'); o.value=v; o.textContent=t; durationA.appendChild(o);
  }
}

// --------- topics UI ----------
function renderTopics(){
  topicsRow.innerHTML = '';
  TOPICS.forEach(t=>{
    const lbl = document.createElement('label');
    lbl.className = 'radio';
    lbl.innerHTML = `<input type="radio" name="paidDomain" value="${t.id}"> ${t.label}`;
    topicsRow.appendChild(lbl);
  });
}
renderTopics();

function bindTopicChangeListeners() {
  document.querySelectorAll('input[name="paidDomain"]')
    .forEach(el => el.addEventListener('change', buildPlan));
}
bindTopicChangeListeners();

function getPaidDomain(){
  const r = document.querySelector('input[name="paidDomain"]:checked');
  return r ? r.value : '';
}

// --------- plan preview ----------
async function buildPlan(){
  const domain = getPaidDomain();
  const months = parseInt(durationC.value||'0',10);
  if(!domain || !months){
    planWrap.style.display='none';
    updateDownload(false);
    return;
  }

  planTableBody.innerHTML = '';
  for(let m=1;m<=months;m++){
    let points = [];
    try {
      points = await loadMonthlyPlan(domain, m);
    } catch (e) {
      console.warn(`Plan load failed for ${domain}/month${m}`, e);
    }
    const tr = document.createElement('tr');

    const tdM = document.createElement('td');
    tdM.textContent = `Month ${m}`;
    tr.appendChild(tdM);

    const tdP = document.createElement('td');
    const ul = document.createElement('ul');
    if (!points.length) {
      const li = document.createElement('li');
      li.textContent = 'Monthly plan coming soon.';
      ul.appendChild(li);
    } else {
      points.forEach(pt=>{ const li=document.createElement('li'); li.textContent=pt; ul.appendChild(li); });
    }
    tdP.appendChild(ul);
    tr.appendChild(tdP);

    planTableBody.appendChild(tr);
  }

  const meta = TOPICS.find(t=>t.id===domain);
  liveProject.textContent = meta?.liveProject || '';

  planWrap.style.display='block';
  updateDownload(true);
}

function updateDownload(ready){
  const domain = getPaidDomain();
  const months = parseInt(durationC.value||'0',10);
  const url = ready ? planPdfUrl(domain, months) : '';
  const enabled = Boolean(url);
  downloadBtn.setAttribute('href', enabled ? url : '#');
  downloadBtn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
  if(enabled){ downloadBtn.setAttribute('download', `Internship_Plan_${domain}_${months}m.pdf`); }
  else{ downloadBtn.removeAttribute('download'); }
}

// --------- UI reactions ----------
function updateResumeNote(){
  const type = $$('input[name="type"]').find(i=>i.checked)?.value;
  resumeReqNote.textContent = (type==='stipend') ? '(required)' : '(optional)';
}

$$('input[name="type"]').forEach(r=>r.addEventListener('change',e=>{
  clearFieldErrs();
  const v = e.target.value;
  stipendBlock.style.display = (v==='stipend') ? 'block' : 'none';
  paidBlock.style.display    = (v==='paid')    ? 'block' : 'none';
  paidYesBlock.style.display='none';
  paidNoBlock .style.display='none';
  durationRowA.style.display = (v==='stipend') ? 'grid' : 'none';
  if(v==='stipend'){ fillDurationStipend(); }
  const passedLbl  = document.getElementById('stipendPassedLbl');
  const collegeLbl = document.getElementById('stipendCollegeLbl');
  if(v==='stipend'){ passedLbl.classList.add('selected'); collegeLbl.classList.add('disabled'); }
  else { passedLbl.classList.remove('selected'); collegeLbl.classList.remove('disabled'); }
  updateResumeNote();
}));

const paidElig = $$('input[name="paidElig"]');
const paidEligErr = $('#paidEligErr');
paidElig.forEach(r=>r.addEventListener('change',e=>{
  const v = e.target.value;
  paidYesBlock.style.display = (v==='yes') ? 'block' : 'none';
  paidNoBlock .style.display = (v==='no')  ? 'block' : 'none';
  clearList(paidEligErr);
}));

durationC.addEventListener('change', ()=>{
  const months = parseInt(durationC.value||'0',10);
  const total = months * MONTH_FEE;
  feeTextC.textContent = '₹ ' + (total||0).toLocaleString('en-IN');
  buildPlan();
});

downloadBtn.addEventListener('click', (e)=>{
  if(downloadBtn.getAttribute('aria-disabled') === 'true'){ e.preventDefault(); }
});

// --------- navigation ----------
nextBtn.addEventListener('click',()=>{
  clearFieldErrs();
  const type = $$('input[name="type"]').find(i=>i.checked)?.value;
  if(!type){ addErr(typeErr,'Please select Paid or Stipend.'); return; }

  let ok = true;
  if(type==='stipend'){
    if(!durationA.value){ ok=false; setFieldErr('durationA','Please select internship duration.'); }
    if(!document.getElementById('stipendYear').value){ ok=false; setFieldErr('stipendYear','Select your Year of Graduation.'); }
    const skills = $$('input[name="skills"]:checked').map(i=>i.value);
    const other = document.getElementById('otherSkill').value.trim();
    if(skills.length===0 && !other){ ok=false; const d=document.querySelector('.err[data-for="skills"]'); if(d) d.textContent='Select at least one skill or type another skill.'; }
    const p = document.getElementById('portfolio').value.trim();
    const l = document.getElementById('linkedin').value.trim();
    if(!p){ ok=false; setFieldErr('portfolio','Portfolio link is required.'); }
    if(!l){ ok=false; setFieldErr('linkedin','LinkedIn link is required.'); }
    if(!ok) return;
    sectionA.style.display='none';
    sectionB.style.display='block';
    updateResumeNote();
  }

  if(type==='paid'){
    const sel = paidElig.find(i=>i.checked)?.value;
    if(!sel){ ok=false; addErr(paidEligErr,'Please select whether you have graduated.'); }
    if(sel==='yes'){
      if(!document.getElementById('paidYear').value){ ok=false; setFieldErr('paidYear','Select your Year of Graduation.'); }
    }
    if(sel==='no'){
      if(!document.getElementById('semester').value){ ok=false; setFieldErr('semester','Select your current semester.'); }
      if(!document.getElementById('expectedYear').value){ ok=false; setFieldErr('expectedYear','Select your Expected Year of Degree Completion.'); }
    }
    if(!ok) return;

    sectionA.style.display='none';
    sectionC.style.display='block';
    planWrap.style.display='none';
    feeTextC.textContent = '₹ 0';
    buildPlan(); // try once on enter
  }
  window.scrollTo({top:0, behavior:'smooth'});
});

topicBackBtn.addEventListener('click',()=>{
  sectionC.style.display='none';
  sectionA.style.display='block';
  window.scrollTo({top:0, behavior:'smooth'});
});

topicNextBtn.addEventListener('click',()=>{
  const domain = getPaidDomain();
  const paidDomainErr = $('#paidDomainErr');
  clearList(paidDomainErr);
  let ok = true;
  if(!domain){ ok=false; addErr(paidDomainErr,'Please select an internship topic.'); }
  if(!durationC.value){ ok=false; setFieldErr('durationC','Please select internship duration.'); }
  if(!ok) return;
  sectionC.style.display='none';
  sectionB.style.display='block';
  updateResumeNote();
  window.scrollTo({top:0, behavior:'smooth'});
});

backBtn.addEventListener('click',()=>{
  const isPaid = $$('input[name="type"]').some(i=>i.checked && i.value==='paid');
  sectionB.style.display='none';
  if(isPaid){ sectionC.style.display='block'; }
  else { sectionA.style.display='block'; }
  window.scrollTo({top:0, behavior:'smooth'});
});


// --------- submit: UNIFIED handler for PDF generation and SheetDB submission ----------
const form = document.getElementById('wizard');

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  ev.stopPropagation();
  if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();

  // --- 1. VALIDATION ---
  clearFieldErrs();
  let ok = true;
  const fName = document.getElementById('firstName'); fName.value = toTitleCase(fName.value.trim());
  const lName = document.getElementById('lastName');  lName.value = toTitleCase(lName.value.trim());

  ok &= requireValue('firstName','First name');
  ok &= requireValue('lastName','Last name');
  ok &= requireValue('collegeName','College');
  ok &= validateEmail('email');
  ok &= validatePhone('phone');

  const type = Array.from(document.getElementsByName('type')).find(i=>i.checked)?.value;
  const resumeEl = document.getElementById('resume');
  if (type === 'stipend') {
    if (!resumeEl || !resumeEl.files || !resumeEl.files.length === 0) {
      ok = false; setFieldErr('resume','Resume is required for stipend applicants.');
    }
  }
  if (!ok) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    // --- 2. COLLECT ALL FORM DATA ---
    const personal = {
      firstName: document.getElementById('firstName').value.trim(),
      lastName:  document.getElementById('lastName').value.trim(),
      college:   document.getElementById('collegeName').value.trim(),
      university:document.getElementById('university').value.trim(),
      email:     document.getElementById('email').value.trim(),
      phone:     document.getElementById('phone').value.trim(),
    };
    const stipend = (type === 'stipend') ? {
      year: document.getElementById('stipendYear').value || '',
      months: document.getElementById('durationA').value || '',
      skills: Array.from(document.querySelectorAll('input[name="skills"]:checked')).map(i=>i.value),
      otherSkill: document.getElementById('otherSkill').value.trim(),
      portfolio: document.getElementById('portfolio').value.trim(),
      github: document.getElementById('github').value.trim(),
      linkedin: document.getElementById('linkedin').value.trim(),
    } : null;
    const paid = (type === 'paid') ? {
      domain: (document.querySelector('input[name="paidDomain"]:checked')?.value) || '',
      months: document.getElementById('durationC').value || '',
      elig: Array.from(document.getElementsByName('paidElig')).find(i=>i.checked)?.value || '',
      year: document.getElementById('paidYear').value || '',
      semester: document.getElementById('semester').value || '',
      expectedYear: document.getElementById('expectedYear').value || '',
    } : null;

    // --- 3. BUILD THE PAYLOAD FOR GOOGLE SHEETS ---
    const payload = {
      "Submission Timestamp": new Date().toISOString(),
      "Internship Type": type ? type.charAt(0).toUpperCase() + type.slice(1) : '',
      "First Name": personal.firstName,
      "Last Name": personal.lastName,
      "College": personal.college,
      "University": personal.university,
      "Email ID": personal.email,
      "Phone Number": personal.phone,
      "Resume File": '', // This will be replaced by the file URL if a resume is uploaded
    };

    if (type === 'stipend' && stipend) {
      payload["Graduated (Stipend)"] = 'Yes';
      payload["Year of Graduation (Stipend)"] = stipend.year;
      payload["Internship Duration (Stipend)"] = stipend.months;
      const allSkills = [...stipend.skills, stipend.otherSkill].filter(Boolean);
      payload["Skills"] = allSkills.join(', ');
      payload["Other Skills"] = stipend.otherSkill;
      payload["Portfolio URL"] = stipend.portfolio;
      payload["GitHub URL"] = stipend.github;
      payload["LinkedIn URL"] = stipend.linkedin;
    }

    if (type === 'paid' && paid) {
      payload["Graduated (Paid)"] = paid.elig;
      payload["Year of Graduation (Paid)"] = paid.year;
      payload["Current Semester (Paid)"] = paid.semester;
      payload["Expected Year of Completion"] = paid.expectedYear;
      payload["Internship Duration (Paid)"] = paid.months;
      payload["Internship Topics"] = paid.domain;
      const totalFee = (parseInt(paid.months, 10) || 0) * MONTH_FEE;
      payload["Total Amount (Paid)"] = totalFee;
    }

    // --- 4. SEND DATA AND RESUME TO THE GOOGLE APPS SCRIPT (UPDATED) ---
    const resumeInput = document.getElementById('resume');
    let finalPayload = { payload: payload }; // Wrap your existing payload

    if (type === 'stipend' && resumeInput.files[0]) {
      const file = resumeInput.files[0];
      const reader = new FileReader();

      // This is an async operation, so we wrap it in a Promise
      const filePromise = new Promise((resolve, reject) => {
        reader.onload = (event) => {
          const fileData = event.target.result.split(',')[1]; // Get Base64 part
          resolve({
            file: fileData,
            mimetype: file.type,
            filename: file.name
          });
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file); // Read the file
      });
      
      // Wait for the file to be read before adding it to the payload
      const fileInfo = await filePromise;
      finalPayload = { ...finalPayload, ...fileInfo };
    }
    
    // ⚠️ IMPORTANT: Paste your new Google Apps Script URL here!
    const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyGP1-2h4_ow9btkBTwhxU3tuVaQsDmtXu3gi7LpcMuXeutkyIic5V-k46Xs8S-wp29sg/exec";

    const res = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(finalPayload)
    });
    
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Submission failed. The server responded: ${errorText}`);
    }
    console.log("✅ Data and resume sent successfully!");


    // --- 5. SHOW SUCCESS PAGE & GENERATE PDF (Only after data is sent) ---
    sectionA.style.display='none';
    sectionB.style.display='none';
    sectionC.style.display='none';
    sectionSuccess.style.display='block';
    window.scrollTo({top:0, behavior:'smooth'});

    summaryDownload.textContent = 'Preparing PDF…';
    summaryDownload.setAttribute('aria-disabled', 'true');
    summaryDownload.classList.add('disabled');
    summaryDownload.removeAttribute('href');
    summaryDownload.removeAttribute('download');

    if (!window.jspdf || !window.jspdf.jsPDF) {
      console.error('jsPDF not loaded. Check the script tag in index.html.');
      summaryDownload.textContent = 'PDF engine not loaded';
      return;
    }
    
    const company = await fetchJSON('assets/company.json');
    const logoBytes = company.logo ? await fetchBytes(company.logo) : null;
    const faqs = getFaqsFor(paid?.domain || (type==='stipend' ? 'embedded' : ''));
    let monthBullets = [];
    let topicMeta = null;
    if (type === 'paid' && paid?.domain && Number(paid?.months) > 0) {
      topicMeta = TOPICS.find(t => t.id === paid.domain) || null;
      for (let m = 1; m <= Number(paid.months); m++) {
        try {
          const pts = await loadMonthlyPlan(paid.domain, m);
          monthBullets.push({ month: m, bullets: pts });
        } catch { monthBullets.push({ month: m, bullets: [] }); }
      }
    }
    
    const pdfBlob = await buildSummaryPDF({
        type, personal, stipend, paid,
        company, logoBytes, monthBullets, topicMeta, faqs,
        monthFee: MONTH_FEE
    });

    if (previousBlobUrl) URL.revokeObjectURL(previousBlobUrl);
    const url = URL.createObjectURL(pdfBlob);
    previousBlobUrl = url;

    const who = (personal.firstName || 'Applicant').replace(/\s+/g,'_');
    summaryDownload.href = url;
    summaryDownload.download = `${who}_Internship_Summary.pdf`;
    summaryDownload.textContent = 'Download Internship Summary (PDF)';
    summaryDownload.setAttribute('aria-disabled', 'false');
    summaryDownload.classList.remove('disabled');

  } catch (err) {
    console.error("❌ Submission process failed:", err);
    alert(err.message); // Show a specific error message to the user

  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit';
  }
});

// --------- init ----------
(function init(){
  const type = Array.from(document.getElementsByName('type')).find(i=>i.checked)?.value;
  resumeReqNote.textContent = (type==='stipend') ? '(required)' : '(optional)';
})();