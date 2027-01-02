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
  // Leather binding, inset cover, brass corners, paw print and ribbon.
  book: [
    ['wood-1','M9 3H28V4H29V8H28V12H27V16H26V20H25V24H24V28H22V29H5V28H3V27H2V23H3V19H4V15H5V11H6V7H7V4H9Z'],
    ['wood-2','M4 23H23V27H5V26H4Z'],
    ['paper-4','M5 23H22V26H5V25H4V24H5Z'],
    ['paper-2','M6 25H21V26H6Z'],
    ['wood-3','M9 4H27V8H26V12H25V16H24V20H23V22H5V19H6V15H7V11H8V7H9Z'],
    ['wood-4','M9 5H11V8H10V12H9V16H8V20H7V21H6V18H7V14H8V10H9Z M12 4H26V5H12Z'],
    ['wood-1','M11 5H12V9H11V13H10V17H9V21H8V17H9V13H10V9H11Z M14 13H16V12H19V13H20V14H21V17H19V18H13V17H12V15H13V14H14Z'],
    ['path-2','M14 15H15V14H16V13H18V14H19V15H20V17H18V16H15V17H13V16H14Z M13 10H15V13H13Z M16 8H18V11H16Z M19 8H21V11H19Z M21 11H23V13H21Z'],
    ['path-3','M9 4H13V5H10V7H8V5H9Z M23 4H27V7H25V6H23Z M20 20H22V18H24V21H20Z M5 19H7V21H5Z'],
    ['paper-5','M9 4H11V5H9Z M24 4H26V5H24Z M21 20H23V21H21Z'],
    ['wood-1','M9 23H14V30H12V29H11V30H8V26H9Z'],
    ['wood-4','M10 23H13V28H10V29H9V26H10Z']
  ],
  board: [
    ['wood-1','M18 0H25V12H119V0H126V12H137V14H141V17H144V39H141V42H137V44H7V42H3V39H0V17H3V14H7V12H18Z'],
    ['wood-4','M20 0H23V14H20Z M121 0H124V14H121Z M7 14H137V16H140V18H142V37H139V40H136V42H8V40H5V37H2V18H5V16H7Z'],
    ['wood-2','M3 36H6V39H138V36H141V38H139V40H136V42H8V40H5V38H3Z'],
    ['paper-3','M9 15H135V17H139V36H136V39H8V36H5V18H9Z'],
    ['paper-4','M9 15H135V16H9Z M5 18H7V35H5Z M20 0H21V10H20Z M121 0H122V10H121Z'],
    ['wood-5','M11 19H35V20H11Z M26 21H43V22H26Z M8 31H24V32H8Z M28 35H52V36H28Z M97 19H127V20H97Z M117 21H135V22H117Z M108 34H134V35H108Z M131 30H139V31H131Z'],
    ['wood-1','M17 10H26V15H24V17H19V15H17Z M118 10H127V15H125V17H120V15H118Z M12 26H16V30H12Z M128 26H132V30H128Z'],
    ['path-2','M19 11H24V14H19Z M120 11H125V14H120Z M13 26H15V28H13Z M129 26H131V28H129Z'],
    ['paper-4','M19 11H22V12H19Z M120 11H123V12H120Z']
  ]
};
function icon(key){
  const grid={gate:'24 20',book:'32 32',board:'144 44'}[key];
  return '<svg class="e-art" aria-hidden="true" viewBox="0 0 '+grid+'" shape-rendering="crispEdges">'+
    drawings[key].map(([color,d])=>'<path fill="var(--e-'+color+')" fill-rule="evenodd" d="'+d+'"/>').join('')+'</svg>';
}
function decorate(node,kind){
  const label=node.textContent.trim();
  node.classList.add('e-piece','e-'+kind);
  if(kind==='symbol'){
    node.innerHTML=icon('book');
    return;
  }
  node.innerHTML=icon(kind==='sign'?'board':'gate')+'<span></span>';
  node.querySelector('span').textContent=label;
}
function applyScene(){
  decorate(document.querySelector('.pixel-beaver .pixel-plaque'),'sign');
  decorate(document.querySelector('.pixel-task-button'),'symbol');
  decorate(document.querySelector('nav [data-page="zoo"]'),'button');
  document.querySelector('nav').classList.add('e-nav');
}
