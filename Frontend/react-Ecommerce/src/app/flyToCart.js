const DURATION = 600;
const START_SIZE = 150;
const END_SIZE = 22;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const inView = (element) => {
  const box = element.getBoundingClientRect();
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  return box.width > 0 && middle.x > 0 && middle.x < window.innerWidth && middle.y > 0 && middle.y < window.innerHeight;
};

const centre = (element) => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// Moves a small copy of the product photo into the cart icon. Starts at the photo, or at `button`
// when the photo is scrolled away. A page with many products passes the right photo itself. Resolves when it lands, or at once when motion is reduced.
export async function flyToCart(button, ownPhoto) {
  const icon = document.querySelector('[data-cart-icon]');
  const photos = ownPhoto ? [ownPhoto] : [...document.querySelectorAll('[data-product-photo]')];
  const photo = photos.find(inView);
  const image = photo || photos.find((element) => element.complete && element.naturalWidth);
  if (reducedMotion() || !icon || !image || document.hidden) return;

  const from = centre(photo || button);
  const to = centre(icon);

  // Sideways and downward movement run on two elements, which bends the path into a gentle arc
  const outer = document.createElement('div');
  outer.setAttribute('aria-hidden', 'true');
  outer.style.cssText = `position:fixed;left:${from.x}px;top:${from.y}px;z-index:2050;pointer-events:none;will-change:transform`;
  const inner = document.createElement('img');
  inner.src = image.currentSrc || image.src;
  inner.alt = '';
  const frame = inner.src.startsWith('blob:') ? '' : 'background:#fff;border-radius:3px;box-shadow:0 4px 16px rgb(0 0 0 / .18);'; // cut-out photos have no background
  inner.style.cssText = `width:${START_SIZE}px;height:${START_SIZE}px;max-width:none;margin:-${START_SIZE / 2}px;object-fit:contain;${frame}will-change:transform`;
  outer.append(inner);
  document.body.append(outer);

  const options = { duration: DURATION, fill: 'forwards' };
  outer.animate({ transform: ['none', `translateX(${to.x - from.x}px)`] }, { ...options, easing: 'cubic-bezier(.45,.05,.75,.6)' });
  const flight = inner.animate(
    [
      { transform: 'translateY(0) scale(.85)', opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.9 },
      { transform: `translateY(${to.y - from.y}px) scale(${END_SIZE / START_SIZE})`, opacity: 0.4 },
    ],
    { ...options, easing: 'cubic-bezier(.3,.1,.3,1)' }
  );
  try {
    await flight.finished;
  } finally {
    outer.remove();
  }
}
