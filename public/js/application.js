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
  const skillSelect=document.querySelector('#skill-select');
  const skillList=document.querySelector('#selected-skills');
  const skills=new Set();
  const renderSkills=()=>{
    skillList.replaceChildren();
    if(!skills.size){const empty=document.createElement('span');empty.className='application-skills__empty';empty.textContent='No skills added yet.';skillList.append(empty);return}
    for(const skill of skills){
      const chip=document.createElement('span');chip.className='application-skill';
      const name=document.createElement('span');name.textContent=skill;
      const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+skill);remove.dataset.removeSkill=skill;
      const input=document.createElement('input');input.type='hidden';input.name='skills';input.value=skill;
      chip.append(name,remove,input);skillList.append(chip);
    }
  };
  document.querySelector('#add-skill').addEventListener('click',()=>{
    const skill=skillSelect.value;if(!skill){skillSelect.focus();return}
    skills.add(skill);renderSkills();skillSelect.value='';message.textContent='';
  });
  skillList.addEventListener('click',event=>{const button=event.target.closest('[data-remove-skill]');if(!button)return;skills.delete(button.dataset.removeSkill);renderSkills()});
  const fileInputs=[...form.querySelectorAll('input[type=file]')];
  const syncFile=input=>{const name=form.querySelector('[data-file-name="'+input.name+'"]');if(name)name.textContent=input.files?.[0]?.name||'No file selected';input.closest('.application-file')?.classList.toggle('has-file',!!input.files?.length)};
  fileInputs.forEach(input=>input.addEventListener('change',()=>syncFile(input)));
  if(new URLSearchParams(location.search).has('opportunity'))history.replaceState(null,'',location.pathname+location.hash);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!skills.size){message.textContent='Add at least one skill before submitting.';skillSelect.focus();return}
    message.textContent='Sending your application…';message.classList.remove('is-success');
    const button=form.querySelector('[type=submit]');button.disabled=true;
    try{
      for(const input of fileInputs){const file=input.files?.[0];if(file&&(file.size>10*1024*1024||!file.name.toLowerCase().endsWith('.pdf')))throw Error('Each document must be a PDF under 10 MB.')}
      if(phone)phone.value=formatPhone(phone.value);
      const response=await fetch(cfg.supabaseUrl+'/functions/v1/network-application',{method:'POST',headers:{apikey:cfg.publishableKey},body:new FormData(form)});
      const result=await response.json().catch(()=>({}));if(!response.ok||!result.received)throw Error(result.message||'We could not receive this application. Please try again.');
      form.reset();skills.clear();renderSkills();fileInputs.forEach(syncFile);
      message.textContent='Application received. Odom AV will review it and contact you by email or phone if an interview is needed.';message.classList.add('is-success');message.scrollIntoView({behavior:'smooth',block:'center'});
    }catch(error){message.textContent=error.message||'Submission failed.'}finally{button.disabled=false}
  });
})();
