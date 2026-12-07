const profile = window.perfil;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (!reducedMotion.matches && !location.hash) {
  document.documentElement.classList.add("loading");
  setTimeout(() => document.documentElement.classList.remove("loading"), 1100);
}

function setContent(id, value) {
  if (value) document.getElementById(id).textContent = value;
}

function linkUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function infoCard(title, detail, symbol, className = "", status = "") {
  const article = document.createElement("article");
  article.className = className;
  const badge = document.createElement("span");
  badge.className = "feature-icon";
  badge.append(icon(symbol));
  const copy = document.createElement("div");
  const heading = document.createElement("h3");
  heading.textContent = title;
  const description = document.createElement("p");
  description.textContent = detail;
  if (status) {
    const meta = document.createElement("span");
    meta.className = "timeline-status";
    meta.textContent = status;
    copy.append(meta);
  }
  copy.append(heading, description);
  article.append(badge, copy);
  return article;
}

if (profile.nombre) {
  for (const brand of document.querySelectorAll("[data-site-name]")) {
    brand.replaceChildren(profile.nombre, brand.querySelector(".brand-dot"));
  }
  const [first, ...rest] = profile.nombre.trim().split(/\s+/);
  const heroTitle = document.querySelector("#hero-title");
  heroTitle.textContent = first;
  if (rest.length) {
    const surname = document.createElement("em");
    surname.textContent = rest.join(" ");
    heroTitle.append(document.createElement("br"), surname);
  }
  document.title = profile.nombre + " | Portafolio personal";
}

setContent("introduccion", profile.introduccion || (profile.nombre
  ? `¡Hola! Soy ${profile.nombre}. Aquí reúno lo que estoy aprendiendo, lo que quiero construir y los proyectos a los que ya les estoy dando forma.`
  : ""));
setContent("biografia", profile.biografia);
setContent("habilidades-intro", profile.habilidadesIntro);
setContent("styleup-resumen", profile.styleUp.resumen);
setContent("styleup-detalles", profile.styleUp.detalles);

if (profile.caracteristicas.length) {
  const symbols = ["spark", "code", "book"];
  document.querySelector("#caracteristicas").replaceChildren(
    ...profile.caracteristicas.map(({ titulo, detalle }, index) =>
      infoCard(titulo, detalle, symbols[index % symbols.length], "feature")),
  );
}

const skills = Object.entries(profile.habilidades);
if (skills.some(([, items]) => items.length)) {
  const rows = skills.filter(([, items]) => items.length).map(([label, items]) => {
    const row = document.createElement("div");
    row.className = "skill-group";
    const title = document.createElement("h3");
    title.textContent = label;
    const list = document.createElement("ul");
    list.className = "skill-chips";
    for (const item of items) {
      const chip = document.createElement("li");
      chip.textContent = item;
      list.append(chip);
    }
    row.append(title, list);
    return row;
  });
  document.querySelector("#lista-habilidades").replaceChildren(...rows);
}

if (profile.trayectoria.length) {
  document.querySelector("#lista-trayectoria").replaceChildren(
    ...profile.trayectoria.map(({ titulo, detalle, estado, tipo }) =>
      infoCard(titulo, detalle, tipo === "estudio" ? "book" : "award", "", estado)),
  );
}

const projectStages = document.querySelector("#styleup-etapas");
for (const { titulo, detalle } of profile.styleUp.etapas) {
  const item = document.createElement("li");
  const heading = document.createElement("h3");
  const description = document.createElement("p");
  heading.textContent = titulo;
  description.textContent = detalle;
  item.append(heading, description);
  projectStages.append(item);
}

const contacts = document.querySelector("#lista-contactos");
for (const { nombre, icono, accion, correo, enlace } of profile.contacto) {
  const href = correo
    ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? "mailto:" + correo : "")
    : linkUrl(enlace);
  if (!href) continue;
  const row = document.createElement("li");
  const link = document.createElement("a");
  const name = document.createElement("span");
  const action = document.createElement("small");
  link.href = href;
  name.textContent = nombre;
  action.textContent = accion;
  link.append(icon(icono), name, action);
  row.append(link);
  contacts.append(row);
}

const menu = document.querySelector(".menu-button");
const nav = document.querySelector(".site-nav");
function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  menu.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
}

menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
nav.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
matchMedia("(min-width: 821px)").addEventListener("change", () => setMenu(false));

const navItems = [...nav.querySelectorAll("a"), document.querySelector(".header-contact")];
const sections = navItems.slice(0, -1).map(item => document.querySelector(item.hash));
function highlightSection() {
  let current = sections[0].id;
  const activationLine = Math.max(130, innerHeight * .3);
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= activationLine) current = section.id;
  }
  if (innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) current = "contacto";
  for (const item of navItems) {
    if (item.hash === "#" + current) item.setAttribute("aria-current", "location");
    else item.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", highlightSection, { passive: true });
window.addEventListener("resize", highlightSection);
highlightSection();

if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        reveal.unobserve(entry.target);
      }
    }
  });
  for (const element of document.querySelectorAll(".feature-list, .career > section, .project, .contact-inner")) {
    if (element.getBoundingClientRect().top > innerHeight + 20) {
      element.classList.add("will-reveal");
      reveal.observe(element);
    }
  }
}

const projectDialog = document.querySelector("#project-dialog");
document.querySelector("#open-project").addEventListener("click", () => projectDialog.showModal());
projectDialog.addEventListener("click", event => {
  if (event.target !== projectDialog) return;
  const bounds = projectDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) projectDialog.close();
});

const canvas = document.querySelector("#studio-canvas");
const actions = document.querySelector("#studio-actions");
const animationButton = document.querySelector("#studio-animation");
const portraitButton = document.querySelector("#studio-portrait");
const studioStatus = document.querySelector("#studio-status");

try {
  const studio = window.createPortfolioStudio(canvas);
  const animationLabel = animationButton.querySelector("span");
  const animationIcon = animationButton.querySelector("use");
  let playing = !reducedMotion.matches;
  let portrait = false;

  function setAnimation(active) {
    playing = active;
    const label = playing ? "Pausar animación" : "Reanudar animación";
    animationLabel.textContent = playing ? "Pausar" : "Animar";
    animationButton.setAttribute("aria-label", label);
    animationButton.title = label;
    animationIcon.setAttribute("href", playing ? "#i-pause" : "#i-play");
    studio.setPlaying(playing);
  }

  function setPortrait(active) {
    portrait = active;
    portraitButton.textContent = portrait ? "Ver estudio" : "Primer plano";
    studio.setPortrait(portrait);
  }

  canvas.hidden = false;
  actions.hidden = false;
  studio.setReducedMotion(reducedMotion.matches);
  studio.draw();
  setAnimation(playing);
  canvas.addEventListener("studioaction", ({ detail }) => {
    if (detail === "type" && portrait) setPortrait(false);
    studioStatus.textContent = { wave: "César te saluda.", type: "César está tecleando." }[detail] || "";
  });
  document.querySelector("#studio-greet").addEventListener("click", () => studio.act("wave"));
  document.querySelector("#studio-type").addEventListener("click", () => studio.act("type"));
  portraitButton.addEventListener("click", () => setPortrait(!portrait));
  document.querySelector("#studio-reset").addEventListener("click", () => setPortrait(false));
  animationButton.addEventListener("click", () => setAnimation(!playing));
  reducedMotion.addEventListener("change", event => {
    studio.setReducedMotion(event.matches);
    setAnimation(!event.matches);
  });
} catch {
  canvas.hidden = true;
  actions.hidden = true;
  document.querySelector("#studio-error").hidden = false;
}
