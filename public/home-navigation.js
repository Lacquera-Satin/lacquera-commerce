(() => {
  'use strict';
  const header=document.querySelector('[data-home-navigation]');
  if(!header||header.dataset.navigationReady)return;
  header.dataset.navigationReady='true';
  const triggers=[...header.querySelectorAll('.compact-nav-trigger')];
  const toggle=header.querySelector('.compact-menu-toggle');
  const menu=document.getElementById(toggle.getAttribute('aria-controls'));
  const desktop=matchMedia('(min-width:1101px)');
  const locale=header.querySelector('.compact-locale');
  function positionLocale(){
    if(!locale)return;
    if(desktop.matches)header.querySelector('.header-actions').insertBefore(locale,header.querySelector('.header-quote'));
    else menu.append(locale);
  }
  positionLocale();
  let active=null;
  let navigationFocus=null;
  const inNavigation=element=>header.querySelector('.desktop-nav').contains(element)||menu.contains(element)||toggle.contains(element)||Boolean(locale?.contains(element));
  const panel=button=>document.getElementById(button.getAttribute('aria-controls'));
  const updatePosition=()=>document.documentElement.style.setProperty('--home-nav-bottom',header.getBoundingClientRect().bottom+'px');
  const sizes=new ResizeObserver(updatePosition);
  [header,document.querySelector('.sc-announcement'),document.querySelector('.lang-switch')].forEach(element=>{if(element)sizes.observe(element);});
  addEventListener('scroll',updatePosition,{passive:true});
  addEventListener('resize',updatePosition);
  updatePosition();
  function closePanel(restoreFocus=false){
    if(!active)return;
    const previous=active;
    panel(previous).hidden=true;
    previous.setAttribute('aria-expanded','false');
    active=null;
    if(restoreFocus)previous.focus({preventScroll:true});
  }
  function openPanel(button){
    closePanel();
    updatePosition();
    active=button;
    panel(button).hidden=false;
    button.setAttribute('aria-expanded','true');
  }
  function closeMenu(restoreFocus=false){
    if(active&&menu.contains(active))closePanel();
    menu.hidden=true;
    toggle.setAttribute('aria-expanded','false');
    if(restoreFocus)toggle.focus({preventScroll:true});
  }
  triggers.forEach(button=>{
    button.addEventListener('click',()=>active===button?closePanel():openPanel(button));
    button.addEventListener('keydown',event=>{
      if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
      event.preventDefault();
      openPanel(button);
      const links=[...panel(button).querySelectorAll('[role="tab"],a')].filter(element=>element.getClientRects().length);
      (event.key==='ArrowDown'?links[0]:links.at(-1))?.focus({preventScroll:true});
    });
    button.closest('.compact-nav-group').addEventListener('focusout',()=>{
      requestAnimationFrame(()=>{
        if(active===button&&!button.closest('.compact-nav-group').contains(document.activeElement))closePanel();
      });
    });
  });
    const tabs=[...header.querySelectorAll('.compact-category-tab')];
    function selectCategory(tab,focus=false){
      tabs.forEach(item=>{
        const selected=item===tab;
        item.setAttribute('aria-selected',String(selected));
        item.tabIndex=selected?0:-1;
        panel(item).hidden=!selected;
      });
      if(focus)tab.focus({preventScroll:true});
    }
    tabs.forEach((tab,index)=>{
      tab.addEventListener('click',()=>selectCategory(tab));
      tab.addEventListener('keydown',event=>{
        let next;
        if(event.key==='ArrowRight')next=(index+1)%tabs.length;
        else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
        else if(event.key==='Home')next=0;
        else if(event.key==='End')next=tabs.length-1;
        else return;
        event.preventDefault();
        selectCategory(tabs[next],true);
      });
    });
  toggle.addEventListener('click',()=>{
    if(!menu.hidden){closeMenu();return;}
    closePanel();
    updatePosition();
    menu.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    menu.querySelector('summary').focus({preventScroll:true});
  });
  menu.querySelectorAll('details').forEach(details=>{
    details.addEventListener('toggle',()=>{
      if(details.open)menu.querySelectorAll('details').forEach(other=>{if(other!==details)other.open=false;});
    });
  });
  menu.addEventListener('click',event=>{
    if(event.target.closest('a'))closeMenu();
  });
  document.addEventListener('pointerdown',event=>{
    if(!inNavigation(event.target))navigationFocus=null;
    if(active&&!active.closest('.compact-nav-group').contains(event.target))closePanel();
    if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))closeMenu();
  });
  document.addEventListener('focusin',event=>{
    navigationFocus=inNavigation(event.target)?event.target:null;
    if(!menu.hidden&&!menu.contains(event.target)&&event.target!==toggle)closeMenu();
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    if(active){event.preventDefault();closePanel(true);}
    if(!menu.hidden){event.preventDefault();closeMenu(true);}
  });
  desktop.addEventListener('change',()=>{
    // A breakpoint can hide and blur a link before the media-query event fires.
    const focused=document.activeElement===document.body?navigationFocus:document.activeElement;
    const desktopHadFocus=header.querySelector('.desktop-nav').contains(focused)||Boolean(locale?.contains(focused));
    const menuHadFocus=menu.contains(focused)||focused===toggle;
    closePanel();
    closeMenu();
    positionLocale();
    if(desktop.matches&&menuHadFocus)triggers[0].focus({preventScroll:true});
    if(!desktop.matches&&desktopHadFocus)toggle.focus({preventScroll:true});
  });
})();
