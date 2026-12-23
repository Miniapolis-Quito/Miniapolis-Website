// Antes del primer fotograma: decide si habrá apertura animada. Si algo falla
// después, el temporizador deja la página completa y visible.
(function () {
  var raiz = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (location.hash && location.hash !== '#contenido') return;
  if (scrollY > 40) return;
  raiz.classList.add('intro');
  setTimeout(function () { raiz.classList.remove('intro'); }, 4000);
}());
