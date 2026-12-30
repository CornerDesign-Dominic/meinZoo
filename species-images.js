import { imageVersions } from './image-versions.js';

// Stabile Art-ID, neue Bildversion nur bei Änderungen innerhalb dieser Art.
export function speciesImage(kind, name) {
  return './species/'+kind+'/images/'+name+'.webp?v='+imageVersions[kind];
}

// Browser laden mit loading="lazy" teils mehrere Bildschirme im Voraus.
// Auch nach einer Suche oder einem Seitenwechsel nur die sichtbaren Zeilen
// plus einen kurzen Vorlauf bedienen. Entfernte Einträge nicht festhalten.
export function observeThumbnails(...roots) {
  function load(img) {
    img.src=img.dataset.thumbnail;
    delete img.dataset.thumbnail;
  }
  const visible = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting || !target.isConnected || !target.dataset.thumbnail)continue;
        visible.unobserve(target);
        load(target);
      }
    },{rootMargin:'160px'});
  function visit(node){
    if(node.nodeType!==1)return;
    const watch=img=>{
      if(!visible)load(img);
      else if(img.isConnected)visible.observe(img);
      else visible.unobserve(img);
    };
    if(node.matches('img[data-thumbnail]'))watch(node);
    else if(node.childElementCount)node.querySelectorAll('img[data-thumbnail]').forEach(watch);
  }
  const changes=new MutationObserver(records=>{
    for(const record of records){
      record.removedNodes.forEach(visit);
      record.addedNodes.forEach(visit);
    }
  });
  for(const root of roots){
    changes.observe(root,{childList:true,subtree:true});
    visit(root);
  }
}
