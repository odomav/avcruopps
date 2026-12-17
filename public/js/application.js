(()=>{
  'use strict';
  const form=document.querySelector('#network-application');if(!form)return;
  const cfg=window.OPPORTUNITY_SITE;
  const phone=form.elements.namedItem('phone');
  const formatPhone=value=>{const raw=String(value||'').trim(),digits=raw.replace(/\D/g,'');const local=digits.length===11&&digits.startsWith('1')?digits.slice(1):digits;return local.length===10?'('+local.slice(0,3)+') '+local.slice(3,6)+'-'+local.slice(6):raw};
  phone?.addEventListener('blur',()=>{phone.value=formatPhone(phone.value)});
  const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  document.querySelector('#home-state').insertAdjacentHTML('beforeend',states.map(code=>'<option value="'+code+'">'+code+'</option>').join(''));
  const message=document.querySelector('#application-message');
  const skillBoard=document.querySelector('.application-skill-board');
  const skillList=document.querySelector('#selected-skills');
  const skillValues=document.querySelector('#skill-values');
  const skillCount=document.querySelector('#skill-count');
  const skillButtons=[...document.querySelectorAll('#available-skills [data-skill]')];
  const skillOrigins=new Map(skillButtons.map((button,index)=>[button,{parent:button.parentElement,index}]));
  const skills=new Set();
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncSkills=()=>{
    skillList.querySelector('.application-skills__empty')?.remove();
    if(!skills.size){const empty=document.createElement('p');empty.className='application-skills__empty';empty.textContent='Your selected skills will appear here.';skillList.append(empty)}
    skillCount.textContent=skills.size+' selected';
    skillValues.replaceChildren(...[...skills].map(skill=>{const input=document.createElement('input');input.type='hidden';input.name='skills';input.value=skill;return input}));
  };
  const moveSkill=button=>{
    const skill=button.dataset.skill;
    const from=button.getBoundingClientRect();
    if(skills.has(skill)){
      skills.delete(skill);
      const {parent,index}=skillOrigins.get(button);
      const next=[...parent.querySelectorAll('[data-skill]')].find(other=>skillOrigins.get(other).index>index);
      parent.insertBefore(button,next||null);
      button.setAttribute('aria-pressed','false');
      button.setAttribute('aria-label','Add '+skill+' to your skill list');
    }else{
      skills.add(skill);
      skillList.append(button);
      button.setAttribute('aria-pressed','true');
      button.setAttribute('aria-label','Remove '+skill+' from your skill list');
    }
    syncSkills();
    if(!reduceMotion.matches&&button.animate){
      const to=button.getBoundingClientRect();
      button.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(.92)`,opacity:.72},{transform:'translate(0,0) scale(1)',opacity:1}],{duration:330,easing:'cubic-bezier(.2,.85,.2,1)'});
    }
    message.textContent='';
  };
  skillButtons.forEach(button=>{button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Add '+button.dataset.skill+' to your skill list')});
  skillBoard.addEventListener('click',event=>{const button=event.target.closest('[data-skill]');if(button&&skillBoard.contains(button))moveSkill(button)});
  const certSection=document.querySelector('#certifications');
  const fileInputs=()=>[...form.querySelectorAll('input[type=file]')];
  const syncFile=input=>{const name=form.querySelector('[data-file-name="'+input.name+'"]');if(name)name.textContent=input.files?.[0]?.name||'No file selected';input.closest('.application-file')?.classList.toggle('has-file',!!input.files?.length)};
  const makeCertUpload=(code,labelText)=>{
    const label=document.createElement('label');label.className='application-file application-cert-file';
    const title=document.createElement('span');title.textContent='Upload '+labelText+' PDF';
    const note=document.createElement('small');note.textContent='Required for this selection · 10 MB maximum';title.append(note);
    const control=document.createElement('span');control.className='application-file__control';
    const button=document.createElement('span');button.className='application-file__button';button.textContent='Choose PDF';
    const filename=document.createElement('span');filename.className='application-file__name';filename.dataset.fileName='cert_pdf_'+code;filename.textContent='No file selected';control.append(button,filename);
    const input=document.createElement('input');input.type='file';input.name='cert_pdf_'+code;input.accept='application/pdf,.pdf';input.required=true;input.setAttribute('aria-label',labelText+' certification PDF');input.addEventListener('change',()=>syncFile(input));
    label.append(title,control,input);return label;
  };
  const syncCert=checkbox=>{const option=checkbox.closest('.application-cert-option');option.querySelector('.application-cert-file')?.remove();option.classList.toggle('is-selected',checkbox.checked);if(checkbox.checked)option.append(makeCertUpload(checkbox.value,checkbox.nextElementSibling.textContent.trim()))};
  certSection.addEventListener('change',event=>{if(event.target.matches('input[name="certifications"]'))syncCert(event.target)});
  fileInputs().forEach(input=>input.addEventListener('change',()=>syncFile(input)));
  if(new URLSearchParams(location.search).has('opportunity'))history.replaceState(null,'',location.pathname+location.hash);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!skills.size){message.textContent='Select at least one skill before submitting.';skillButtons[0].focus();return}
    message.textContent='Sending your application…';message.classList.remove('is-success');
    const button=form.querySelector('[type=submit]');button.disabled=true;
    try{
      let totalBytes=0;
      for(const input of fileInputs()){const file=input.files?.[0];if(input.required&&!file)throw Error('Upload a PDF for each selected certification and your resume.');if(file){totalBytes+=file.size;if(file.size>10*1024*1024||!file.name.toLowerCase().endsWith('.pdf')||file.type!=='application/pdf')throw Error('Each document must be a PDF under 10 MB.')}}
      if(totalBytes>30*1024*1024)throw Error('Combined application PDFs must be under 30 MB.');
      if(certSection.querySelector('input[name="certifications"]:checked')||form.querySelector('input[name="partner_share_consent"]:checked')){
        const capability=await fetch(cfg.supabaseUrl+'/functions/v1/network-application?capabilities=1',{headers:{apikey:cfg.publishableKey}}).catch(()=>null);
        const features=await capability?.json().catch(()=>({}));
        if(!capability?.ok||features?.certification_uploads!==true)throw Error('Credential uploads and partner sharing are temporarily unavailable. Your application has not been sent; please try again shortly.');
      }
      if(phone)phone.value=formatPhone(phone.value);
      const response=await fetch(cfg.supabaseUrl+'/functions/v1/network-application',{method:'POST',headers:{apikey:cfg.publishableKey},body:new FormData(form)});
      const result=await response.json().catch(()=>({}));if(!response.ok||!result.received)throw Error(result.message||'We could not receive this application. Please try again.');
      form.reset();skills.clear();skillButtons.forEach(button=>{const {parent,index}=skillOrigins.get(button);const next=[...parent.querySelectorAll('[data-skill]')].find(other=>skillOrigins.get(other).index>index);parent.insertBefore(button,next||null);button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Add '+button.dataset.skill+' to your skill list')});syncSkills();certSection.querySelectorAll('input[name="certifications"]').forEach(syncCert);fileInputs().forEach(syncFile);
      message.textContent='Application received. Odom AV will review it and contact you by email or phone if an interview is needed.';message.classList.add('is-success');message.scrollIntoView({behavior:'smooth',block:'center'});
    }catch(error){message.textContent=error.message||'Submission failed.'}finally{button.disabled=false}
  });
})();
