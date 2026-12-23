// Antes del primer fotograma: decide si la página será el recorrido en 3D o su
// versión quieta (movimiento reducido, sin WebGL2). Sin JavaScript, versión quieta.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.WebGL2RenderingContext) return;
  document.documentElement.classList.add('viva');
}());
