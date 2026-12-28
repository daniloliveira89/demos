const projects = [
  ["Finish carpentry", "The fireplace built-in"],
  ["Interior remodeling", "The fitted utility room"],
  ["Exterior woodwork", "The cedar garden gate"]
];
const photos = document.querySelectorAll(".feature-photo");
const frame = document.querySelector(".project-window");
const caption = document.querySelector(".feature-caption [aria-live]");
const track = document.querySelector(".project-track");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
frame.classList.add("opening");
let featured = 0;

function showFeatured(direction) {
  frame.classList.remove("opening");
  const outgoing = photos[featured];
  featured = (featured + direction + projects.length) % projects.length;
  photos.forEach((photo, index) => {
    photo.setAttribute("aria-hidden", String(index !== featured));
  });
  track.style.setProperty("--offset", featured * 100 + "%");
  const incoming = photos[featured];
  for (const element of [...photos, caption]) {
    element.getAnimations().forEach(animation => animation.cancel());
  }
  if (!reducedMotion.matches) {
    const easing = "cubic-bezier(.22,.72,.24,1)";
    const duration = 780;
    const mask = direction > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
    outgoing.animate([
      { opacity: 1, transform: "scale(1)" },
      { opacity: 1, transform: "scale(1.04)" }
    ], { duration, easing });
    incoming.animate([
      { clipPath: mask, transform: "scale(1.07)", zIndex: 1 },
      { clipPath: "inset(0)", transform: "scale(1)", zIndex: 1 }
    ], { duration, easing });
    caption.animate([
      { opacity: 0, transform: "translateY(9px)" },
      { opacity: 1, transform: "none" }
    ], { duration: 520, easing });
  }
  document.querySelector("#featureMaterial").textContent = projects[featured][0];
  document.querySelector("#featureTitle").textContent = projects[featured][1];
}
const [previous, next] = document.querySelectorAll(".feature-controls button");
previous.addEventListener("click", () => showFeatured(-1));
next.addEventListener("click", () => showFeatured(1));

let touchStart;
frame.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
frame.addEventListener("touchend", event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
    showFeatured(dx < 0 ? 1 : -1);
  }
}, { passive: true });
