(function(){
  // Optional form service endpoint (e.g. Formspree). Leave empty to use the email fallback.
  var FORM_ENDPOINT='https://live.skillready.com.au/api/public/enquiry'; // Live: makes a Lead (source website) and emails info@
  var t=document.querySelector('.nav__toggle'),l=document.getElementById('navlinks');
  if(t&&l){
    t.addEventListener('click',function(){var o=l.classList.toggle('open');t.setAttribute('aria-expanded',o)});
    l.addEventListener('click',function(e){if(e.target.tagName==='A'){l.classList.remove('open');t.setAttribute('aria-expanded','false')}});
  }
  var sel=document.getElementById('optionSelect');
  document.querySelectorAll('[data-option]').forEach(function(b){
    b.addEventListener('click',function(){if(sel)sel.value=b.getAttribute('data-option')});
  });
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
      var data={_gotcha:(f._gotcha?f._gotcha.value:''),name:n,email:em,phone:f.phone.value,company:f.company.value,option:f.option.value,location:f.location.value,people:f.people.value,message:f.message.value,page:location.pathname};
      if(FORM_ENDPOINT){
        var b=f.querySelector('button[type=submit]');b.disabled=true;b.textContent='Sending...';
        fetch(FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
          .then(function(r){if(!r.ok)throw 0;b.textContent='Send enquiry';b.disabled=false;f.reset();ok.innerHTML='<strong>Thanks, we\u2019ve received your enquiry.</strong><span>We\u2019ll be in touch soon. If it\u2019s urgent, call 0436 377 883.</span>';ok.hidden=false})
          .catch(function(){b.disabled=false;b.textContent='Send enquiry';mailto(data)});
        return;
      }
      mailto(data);
    });
    function mailto(d){
      var body='Name: '+d.name+'\nEmail: '+d.email+'\nPhone: '+d.phone+'\nCompany: '+d.company+'\nCourse option: '+d.option+'\nLocation: '+d.location+'\nNumber of people: '+d.people+'\nPage: '+d.page+'\n\n'+d.message;
      var href='mailto:info@skillready.com.au?subject='+encodeURIComponent('Skill Ready enquiry – '+d.option)+'&body='+encodeURIComponent(body);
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
