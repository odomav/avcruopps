(()=>{
  'use strict';
  const form=document.querySelector('#network-application');if(!form)return;
  const phone=form.elements.namedItem('phone');
  const formatPhone=value=>{const raw=String(value||'').trim(),digits=raw.replace(/\D/g,'');const local=digits.length===11&&digits.startsWith('1')?digits.slice(1):digits;return local.length===10?`(${local.slice(0,3)}) ${local.slice(3,6)}-${local.slice(6)}`:raw};
  phone?.addEventListener('blur',()=>{phone.value=formatPhone(phone.value)});
  const cfg=window.OPPORTUNITY_SITE,kind=document.body.dataset.applicationKind;
  const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  document.querySelector('#home-state').insertAdjacentHTML('beforeend',states.map(code=>`<option value="${code}">${code}</option>`).join(''));
  const params=new URLSearchParams(location.search),id=params.get('opportunity');
  const message=document.querySelector('#application-message');
  const opportunity=document.querySelector('#selected-opportunity');
  const select=form.elements.namedItem('role_code');
  if(id&&/^[a-f\d-]{36}$/i.test(id)){
    form.elements.namedItem('opportunity_id').value=id;
    const table=kind==='freelancer'?'crew_opportunity_public':'notices';
    fetch(`${cfg.supabaseUrl}/rest/v1/${table}?select=${kind==='freelancer'?'title,role_name,role_code':'title,category'}&id=eq.${encodeURIComponent(id)}&limit=1`,{headers:{apikey:cfg.publishableKey,Authorization:`Bearer ${cfg.publishableKey}`}})
      .then(async r=>r.ok?r.json():[]).then(rows=>{if(!rows[0])return;opportunity.hidden=false;opportunity.textContent=`Applying for: ${[rows[0].role_name,rows[0].title].filter(Boolean).join(' · ')}`;if(select&&rows[0].role_code&&[...select.options].some(o=>o.value===rows[0].role_code))select.value=rows[0].role_code}).catch(()=>{});
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();message.textContent='Sending your application…';message.classList.remove('is-success');
    const button=form.querySelector('[type=submit]');button.disabled=true;
    try{
      if(phone)phone.value=formatPhone(phone.value);
      const data=new FormData(form);
      const response=await fetch(`${cfg.supabaseUrl}/functions/v1/network-application`,{method:'POST',headers:{apikey:cfg.publishableKey},body:data});
      const result=await response.json().catch(()=>({}));if(!response.ok||!result.received)throw Error(result.message||'We could not receive this application. Please try again.');
      form.reset();opportunity.hidden=true;message.textContent='Application received. Odom AV will review it and contact you by email or phone if an interview is needed.';message.classList.add('is-success');message.scrollIntoView({behavior:'smooth',block:'center'});
    }catch(error){message.textContent=error.message||'Submission failed.'}finally{button.disabled=false}
  });
})();
