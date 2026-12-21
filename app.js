(function(){
  // Optional form service endpoint (e.g. Formspree). Leave empty to use the email fallback.
  var FORM_ENDPOINT='https://live.skillready.com.au/api/public/enquiry'; // Live: makes a Lead (source website) and emails info@
  var t=document.querySelector('.nav__toggle'),l=document.getElementById('navlinks');
  if(t&&l){
    t.addEventListener('click',function(){var o=l.classList.toggle('open');t.setAttribute('aria-expanded',o)});
    l.addEventListener('click',function(e){if(e.target.tagName==='A'){l.classList.remove('open');t.setAttribute('aria-expanded','false')}});
  }
  var sel=document.getElementById('optionSelect');
  // Ticket picker: shown when "Ticket through RPL" is chosen; tick more than one.
  var tp=document.getElementById('tpick'),tb=document.getElementById('tpickBtn'),tpan=document.getElementById('tpickPanel'),ttxt=document.getElementById('tpickTxt');
  var tboxes=tp?[].slice.call(tp.querySelectorAll('input[name=tickets]')):[];
  function tSum(){if(!ttxt)return;var n=tboxes.filter(function(x){return x.checked}).map(function(x){return x.getAttribute('data-name')});ttxt.textContent=n.length?n.join(', '):'Choose tickets'}
  function tOpen(o){if(!tpan)return;tpan.hidden=!o;tb.setAttribute('aria-expanded',o)}
  function tShow(){if(tp)tp.hidden=!sel||sel.value!=='Ticket through RPL';if(tp&&tp.hidden)tOpen(false)}
  function tTick(code){tboxes.forEach(function(x){if(x.value===code)x.checked=true});tSum()}
  if(tp){
    tb.addEventListener('click',function(){tOpen(tpan.hidden)});
    document.getElementById('tpickDone').addEventListener('click',function(){tOpen(false);tb.focus()});
    tboxes.forEach(function(x){x.addEventListener('change',tSum)});
    document.addEventListener('click',function(e){if(!tp.contains(e.target))tOpen(false)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!tpan.hidden){tOpen(false);tb.focus()}});
    if(sel)sel.addEventListener('change',tShow);
  }
  // Carry the course (and ticket) from any enquiry button to the form, on this page or on the Contact page.
  var bd=document.body,pOpt=bd.getAttribute('data-enq-option'),pTk=bd.getAttribute('data-enq-ticket');
  var CU=/contact-us(\.html)?([?#]|$)/;
  function setOpt(o){if(sel&&o&&[].some.call(sel.options,function(x){return x.value===o||x.text===o}))sel.value=o}
  document.querySelectorAll('a[href*="contact-us"],a[href="#enquire"],[data-option]').forEach(function(b){
    var o=b.getAttribute('data-option')||pOpt;if(!o)return;
    b.addEventListener('click',function(e){
      var h=b.getAttribute('href')||'';
      if(document.getElementById('enquiryForm')&&(!h||h.charAt(0)==='#'||CU.test(h)&&CU.test(location.pathname))){setOpt(o);if(pTk)tTick(pTk);tShow();return}
      if(CU.test(h)){var q='?need='+encodeURIComponent(o)+(pTk&&o===pOpt?'&ticket='+encodeURIComponent(pTk):'');b.setAttribute('href',h.split(/[?#]/)[0]+q+'#enquire')}
    });
  });
  var qs=new URLSearchParams(location.search);
  if(qs.get('need'))setOpt(qs.get('need'));
  (qs.get('ticket')||'').split(',').forEach(function(c){if(c)tTick(c)});
  tSum();tShow();
  var y=document.getElementById('yr');if(y)y.textContent=new Date().getFullYear();

  var f=document.getElementById('enquiryForm');
  if(f){
    var err=document.getElementById('formErr'),ok=document.getElementById('formOk'),okMsg=document.getElementById('formOkMsg');
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(f._gotcha&&f._gotcha.value)return;
      var n=f.name.value.trim(),em=f.email.value.trim();
      var emOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
      f.name.setAttribute('aria-invalid',!n);f.email.setAttribute('aria-invalid',!emOk);
      if(!n||!emOk){err.hidden=false;ok.hidden=true;(n?f.email:f.name).focus();return}
      err.hidden=true;
      var data={_gotcha:(f._gotcha?f._gotcha.value:''),name:n,email:em,phone:f.phone.value,company:f.company.value,option:f.option.value,tickets:(f.option.value==='Ticket through RPL'?tboxes.filter(function(x){return x.checked}).map(function(x){return x.value}):[]),location:f.location.value,people:f.people.value,message:f.message.value,page:location.pathname};
      if(FORM_ENDPOINT){
        var b=f.querySelector('button[type=submit]');b.disabled=true;b.textContent='Sending...';
        fetch(FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
          .then(function(r){if(!r.ok)throw 0;b.textContent='Send enquiry';b.disabled=false;f.reset();tSum();tShow();ok.innerHTML='<strong>Thanks, we\u2019ve received your enquiry.</strong><span>We\u2019ll be in touch soon. If it\u2019s urgent, call 0436 377 883.</span>';ok.hidden=false})
          .catch(function(){b.disabled=false;b.textContent='Send enquiry';mailto(data)});
        return;
      }
      mailto(data);
    });
    function mailto(d){
      var body='Name: '+d.name+'\nEmail: '+d.email+'\nPhone: '+d.phone+'\nCompany: '+d.company+'\nCourse option: '+d.option+(d.tickets.length?'\nTickets: '+d.tickets.join(', '):'')+'\nLocation: '+d.location+'\nNumber of people: '+d.people+'\nPage: '+d.page+'\n\n'+d.message;
      var href='mailto:info@skillready.com.au?subject='+encodeURIComponent('Skill Ready enquiry – '+(d.tickets.length?d.tickets.join(', ')+(d.tickets.length>1?' tickets':' ticket'):d.option))+'&body='+encodeURIComponent(body);
      ok.hidden=false;
      try{window.top.location.href=href}catch(x){window.location.href=href}
    }
  }
  // Hide the mobile sticky button while the enquiry form is on screen
  var m=document.querySelector('.mcta'),enq=document.getElementById('enquire');
  if(m&&enq&&'IntersectionObserver' in window){
    new IntersectionObserver(function(es){es.forEach(function(x){m.classList.toggle('is-hidden',x.isIntersecting)})},{threshold:.05}).observe(enq);
  }
})();
