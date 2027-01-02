// Each group is a colour role and a path on a 24 x 20 pixel grid.
const drawings = {
  gate: [
    ['wood-1','M1 18h1V9H1V7h3V5h3V3h3V1h4v2h3v2h3v2h3v2h-1v9h1v2h-8v-2h1v-6H8v6h1v2H1z'],
    ['wood-4','M3 9h4v9H3zM17 9h4v9h-4zM4 7h3V6h2V4h6v2h2v1h3v2H4z'],
    ['wood-2','M6 10h1v7H6zM20 10h1v7h-1zM8 9h8v2H8z'],
    ['path-3','M4 10h1v7H4zM18 10h1v7h-1zM8 6h2V4h4v2h2v1H8zM3 18h4v1H3zM17 18h4v1h-4z'],
    ['leaf-2','M0 17h1v-2h2v2h2v2H0zM19 18h1v-2h2v-2h2v5h-5zM2 7h2V5h2V3h3V2h2v2H8v2H6v2H2zM13 2h3v1h2v2h3v2h1v1h-4V6h-2V4h-3z'],
    ['leaf-5','M1 16h2v1H1zM21 16h2v1h-2zM4 5h2v1H4zM7 3h2v1H7zM17 4h1v1h-1zM19 6h2v1h-2z'],
    ['wood-1','M11 5h2v2h-2zM4 12h2v1H4zM18 12h2v1h-2z']
  ],
  book: [
    ['wood-1','M3 16h1v-4h1V8h1V4h1V1h13v1h2v4h-1v4h-1v4h-1v5H5v-1H3z'],
    ['wood-3','M5 14h1v-4h1V6h1V2h12v4h-1v4h-1v4z'],
    ['wood-4','M6 13h1V9h1V5h1V2h2v3h-1v4H9v4zM12 3h7v1h-7z'],
    ['path-2','M12 9h1V7h3v1h1v2h-1v1h-4zM11 6h1v2h-1zM13 5h1v1h-1zM16 5h1v2h-1zM18 7h1v1h-1z'],
    ['paper-4','M5 15h13v2H5z'],['paper-2','M6 16h11v1H6z'],
    ['leaf-2','M8 15h3v5l-2-1-2 1z']
  ],
  twig: [
    ['leaf-1','M3 3h6v2h2v4h2V6h2V2h4v6h-2v2h-2v2h2v2h3v2h2v2h-4v-2h-3v-2h-4v2H4v-4h2v-2h4V9H6V7H3z'],
    ['leaf-4','M4 4h4v2h2v2H7V7H5zM6 13h2v-2h4v2h-2v2H6zM15 7h1V3h2v4h-1v2h-2z'],
    ['leaf-5','M5 4h3v1H5zM7 12h3v1H7zM16 3h2v2h-2z']
  ],
  check: [['leaf-2','M2 10h4v2h2v2h2v-3h2V9h2V7h2V5h2V3h4v5h-2v2h-2v2h-2v2h-2v2h-2v2H7v-2H5v-2H2z']],
  lock: [['wood-1','M5 8h1V4h2V2h8v2h2v4h2v11H4V8zM9 8h6V5H9z'],['path-2','M6 10h12v7H6z'],['wood-1','M10 11h4v3h-1v2h-2v-2h-1z']]
};
function icon(key){
  return '<svg class="e-art" aria-hidden="true" viewBox="0 0 24 20" shape-rendering="crispEdges">'+
    drawings[key].map(([color,d])=>'<path fill="var(--e-'+color+')" fill-rule="evenodd" d="'+d+'"/>').join('')+'</svg>';
}
function decorate(node,kind,state){
  const label=node.textContent.trim();
  node.classList.add('e-piece','e-'+kind);
  node.dataset.state=state;
  const marker=state==='locked'?'lock':state==='selected'?'check':null;
  const badge=marker?'<span class="e-badge">'+icon(marker)+'</span>':'';
  if(kind==='sign'){
    node.innerHTML='<i aria-hidden="true"></i>'+icon('twig')+'<span></span>'+icon(marker||'twig');
    node.querySelector('span').textContent=label;
  } else if(kind==='symbol'){
    node.innerHTML=icon('book')+badge;
  } else {
    node.innerHTML=icon('gate')+'<span></span>'+badge;
    node.querySelector('span').textContent=label;
  }
}
function applyScene(){
  const sign=document.querySelector('.pixel-beaver .pixel-plaque');
  const book=document.querySelector('.pixel-task-button');
  const zoo=document.querySelector('nav [data-page="zoo"]');
  decorate(sign,'sign','normal');
  decorate(book,'symbol','normal');
  decorate(zoo,'button','selected');
  document.querySelector('nav').classList.add('e-nav');
}
