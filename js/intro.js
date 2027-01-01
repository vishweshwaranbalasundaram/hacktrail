/* HackTrail intro: a dotted trail draws across three pins, the name rises in,
   then the screen lifts away. Shown once per browser session; tap to skip;
   skipped entirely for people who ask their device for reduced motion. */
(function(){
  const el = document.getElementById('splash');
  if(!el) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try{ seen = sessionStorage.getItem('hacktrail_intro') === '1'; }catch(e){}
  if(reduce || seen){ el.remove(); return; }
  try{ sessionStorage.setItem('hacktrail_intro', '1'); }catch(e){}
  document.documentElement.style.overflow = 'hidden';
  let done = false;
  function finish(){
    if(done) return; done = true;
    el.classList.add('out');
    document.documentElement.style.overflow = '';
    setTimeout(() => el.remove(), 800);
  }
  el.addEventListener('click', finish);
  document.addEventListener('keydown', function onKey(){ finish(); document.removeEventListener('keydown', onKey); });
  setTimeout(finish, 2900);
})();
