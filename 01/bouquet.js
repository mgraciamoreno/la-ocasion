import { createResultDelivery } from "../shared/result-mail.js";
import { downloadPng, mountWallpaper } from "../shared/wallpaper.js";

const minFlowers = 3;
const maxFlowers = 5;
const positionsBySize = {
  3: [{ x: 365, y: 1510, radius: 152 }, { x: 710, y: 1380, radius: 155 }, { x: 1055, y: 1510, radius: 152 }],
  4: [{ x: 320, y: 1515, radius: 142 }, { x: 555, y: 1385, radius: 145 },
    { x: 835, y: 1380, radius: 145 }, { x: 1090, y: 1515, radius: 142 }],
  5: [{ x: 245, y: 1535, radius: 119 }, { x: 475, y: 1430, radius: 122 },
    { x: 720, y: 1360, radius: 125 }, { x: 965, y: 1430, radius: 122 }, { x: 1195, y: 1535, radius: 119 }],
};

function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}

function action(label) {
  const button = node("button", label);
  button.type = "button";
  return button;
}

function startMusic(container) {
  const track = node("audio");
  track.src = imageUrl("nuestra-cancion.mp3");
  track.loop = true;
  const toggle = action("Reproducir música");
  toggle.className = "bouquet__music";
  const play = () => track.play().catch(() => {
    toggle.textContent = "Reproducir música";
  });
  track.addEventListener("playing", () => { toggle.textContent = "Pausar música"; });
  track.addEventListener("pause", () => { toggle.textContent = "Reproducir música"; });
  toggle.addEventListener("click", () => {
    if (track.paused) void play();
    else track.pause();
  });
  window.addEventListener("pagehide", () => track.pause(), { once: true });
  container.prepend(toggle, track);
  void play();
}

function imageUrl(file) {
  return new URL(file, import.meta.url);
}

async function loadImage(file) {
  const image = new Image();
  image.src = imageUrl(file);
  await image.decode();
  return image;
}

function paintArc(ctx, text, y, depth, width, fontSize) {
  ctx.font = fontSize + "px Georgia, serif";
  const letters = Array.from(text);
  const advances = letters.map(letter => ctx.measureText(letter).width);
  const total = advances.reduce((sum, advance) => sum + advance, 0);
  const scale = Math.min(1, width / total);
  let offset = -total / 2;
  letters.forEach((letter, index) => {
    const x = (offset + advances[index] / 2) * scale;
    const relative = x / (width / 2);
    ctx.save();
    ctx.translate(720 + x, y + depth * relative ** 2);
    ctx.rotate(Math.atan(4 * depth * relative / width));
    ctx.scale(scale, 1);
    ctx.fillText(letter, 0, 0);
    ctx.restore();
    offset += advances[index];
  });
}

function paintBouquet(ctx, { width, height }, content, squirrel, flowers, placements) {
  ctx.save();
  ctx.scale(width / 1440, height / 2560);
  const paper = ctx.createLinearGradient(0, 0, 0, 2560);
  paper.addColorStop(0, "#fffbf6");
  paper.addColorStop(1, "#f5d6e0");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1440, 2560);
  ctx.strokeStyle = "#b98c65";
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 72, 1300, 2416);
  ctx.strokeStyle = "#dfba9c";
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 92, 1260, 2376);

  const scale = Math.min(1220 / squirrel.width, 1490 / squirrel.height);
  const squirrelWidth = squirrel.width * scale;
  const squirrelHeight = squirrel.height * scale;
  ctx.drawImage(squirrel, (1440 - squirrelWidth) / 2, 1430 - squirrelHeight / 2,
    squirrelWidth, squirrelHeight);

  placements.forEach(({ x, y }) => {
    ctx.beginPath();
    ctx.moveTo(648 + (x - 648) * .14, 1730);
    ctx.quadraticCurveTo(648 + (x - 648) * .45, 1595, x, y);
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#637951";
    ctx.stroke();
  });

  ctx.fillStyle = "#af506c";
  ctx.beginPath();
  ctx.moveTo(648, 1605);
  ctx.bezierCurveTo(470, 1475, 478, 1705, 648, 1626);
  ctx.bezierCurveTo(890, 1775, 898, 1545, 648, 1605);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(648, 1619, 29, 22, 0, 0, 2 * Math.PI);
  ctx.fillStyle = "#cb718b";
  ctx.fill();

  placements.forEach(({ x, y, radius }, index) => {
    const image = flowers[index];
    const crop = Math.min(image.width, image.height);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(image, (image.width - crop) / 2, (image.height - crop) / 2,
      crop, crop, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#fff6ee";
    ctx.stroke();
  });

  ctx.fillStyle = "#74394c";
  ctx.textAlign = "center";
  paintArc(ctx, content.greeting, 415, 115, 1090, 78);
  const split = content.dedication.indexOf(",") + 1;
  paintArc(ctx, content.dedication.slice(0, split), 2215, -91, 1130, 53);
  paintArc(ctx, content.dedication.slice(split).trim(), 2310, -72, 1030, 52);
  ctx.restore();
}

function addBouquetNotes(root, flowers, placements) {
  const figure = root.querySelector("figure");
  const notes = node("div");
  notes.className = "bouquet__messages";
  const svgNamespace = "http://www.w3.org/2000/svg";
  const lines = document.createElementNS(svgNamespace, "svg");
  lines.classList.add("bouquet__connections");
  lines.setAttribute("aria-hidden", "true");
  const all = action("Abrir todas las dedicatorias");
  all.className = "bouquet__toggle-notes";
  const entries = flowers.map(({ name, description, note }, index) => {
    const marker = action(String(index + 1));
    const { x, y } = placements[index];
    marker.className = "wallpaper__spot bouquet__marker";
    marker.style.left = x / 14.4 + "%";
    marker.style.top = y / 25.6 + "%";
    marker.setAttribute("aria-label", name);
    const message = node("section");
    message.id = "bouquet-message-" + (index + 1);
    message.className = "bouquet__message";
    const dedication = node("p");
    dedication.append(node("em", note));
    message.append(node("h2", (index + 1) + ". " + name), node("p", description), dedication);
    marker.setAttribute("aria-controls", message.id);
    const line = document.createElementNS(svgNamespace, "path");
    marker.addEventListener("click", () => {
      setOpen({ marker, message, line }, message.hidden);
      updateAllLabel();
      drawConnections();
    });
    figure.append(marker);
    notes.append(message);
    lines.append(line);
    const entry = { marker, message, line };
    setOpen(entry, false);
    return entry;
  });

  function setOpen({ marker, message, line }, open) {
    message.hidden = !open;
    marker.setAttribute("aria-expanded", String(open));
    line.style.display = open ? "" : "none";
  }

  function updateAllLabel() {
    all.textContent = entries.every(({ message }) => !message.hidden)
      ? "Cerrar todas las dedicatorias"
      : "Abrir todas las dedicatorias";
  }

  function drawConnections() {
    const box = root.getBoundingClientRect();
    const art = figure.getBoundingClientRect();
    entries.forEach(({ marker, message, line }, index) => {
      if (message.hidden) return;
      const start = marker.getBoundingClientRect();
      const end = message.getBoundingClientRect();
      const x = start.left + start.width / 2 - box.left;
      const y = start.bottom - box.top;
      const lane = 5 + (entries.length - index - 1) * 5;
      const bend = art.bottom - box.top + 6 + index * 4;
      const endX = end.left - box.left;
      const endY = end.top - box.top + 20;
      line.setAttribute("d",
        `M ${x} ${y} C ${x} ${bend - 22}, ${lane} ${bend - 22}, ${lane} ${bend} V ${endY} H ${endX}`);
    });
  }

  all.addEventListener("click", () => {
    const open = entries.some(({ message }) => message.hidden);
    entries.forEach(entry => setOpen(entry, open));
    updateAllLabel();
    drawConnections();
  });
  root.prepend(all);
  root.append(notes, lines);
  const observer = new ResizeObserver(drawConnections);
  observer.observe(root);
  observer.observe(figure);
  for (const { message } of entries) observer.observe(message);
  return () => observer.disconnect();
}

export function mount(container, { content, experienceId, plannedDate }) {
  const { title, intro, welcome = intro, greeting, dedication, restart, flowers, simulateMail } = content;
  if (![title, intro, welcome, greeting, dedication, restart].every(value => typeof value === "string" && value.trim())
    || !Array.isArray(flowers) || flowers.length !== 12
    || !flowers.every(({ name, description, note, image }, index) =>
      [name, description, note].every(value => typeof value === "string" && value.trim())
      && image === String(index + 1).padStart(2, "0") + ".webp")) {
    throw new Error("Contenido incompleto");
  }

  const card = node("section");
  card.className = "letter bouquet";
  container.classList.add("bouquet-stage");
  container.replaceChildren(card);
  const deliver = createResultDelivery(async () => {});

  function showWelcome() {
    const heading = node("h1", title);
    heading.className = "letter__message";
    heading.tabIndex = -1;
    const squirrel = node("img");
    squirrel.className = "bouquet__welcome-art";
    squirrel.src = imageUrl("squirrel-cupcake.webp");
    squirrel.alt = "Una ardilla sonriente sostiene un cupcake";
    const next = action("Elegir flores");
    next.addEventListener("click", () => start(true));
    card.classList.add("bouquet--welcome");
    card.replaceChildren(heading, node("p", welcome), squirrel, next);
    requestAnimationFrame(() => { if (heading.isConnected) heading.focus(); });
  }

  function start(moveFocus = false) {
    card.classList.remove("bouquet--welcome");
    const selected = new Set();
    const heading = node("h1", title);
    heading.className = "letter__message";
    heading.tabIndex = -1;
    const grid = node("div");
    grid.className = "bouquet__flowers";
    const footer = node("div");
    footer.className = "bouquet__footer";
    const count = node("p");
    count.setAttribute("role", "status");
    const finish = action("A ver el ramo...");
    const feedback = node("p");
    feedback.className = "feedback";
    feedback.setAttribute("role", "status");
    const controls = [];

    function updateSelection() {
      count.textContent = selected.size + " seleccionadas · elige de " + minFlowers + " a " + maxFlowers;
      finish.disabled = selected.size < minFlowers;
      controls.forEach(({ index, toggle, tile }) => {
        const chosen = selected.has(index);
        tile.dataset.selected = String(chosen);
        toggle.textContent = chosen ? "Quitar del ramo" : "Añadir al ramo";
        toggle.disabled = !chosen && selected.size === maxFlowers;
      });
    }

    flowers.forEach((flower, index) => {
      const tile = node("details");
      tile.name = "bouquet-flower";
      const summary = node("summary");
      const photo = node("img");
      photo.src = imageUrl("flowers/" + flower.image);
      photo.alt = "";
      photo.width = 160;
      photo.height = 160;
      summary.append(photo, node("span", flower.name));
      const detail = node("div");
      detail.className = "bouquet__note";
      const toggle = action("Añadir al ramo");
      toggle.addEventListener("click", () => {
        if (selected.has(index)) selected.delete(index);
        else if (selected.size < maxFlowers) selected.add(index);
        updateSelection();
      });
      detail.append(node("p", flower.description), toggle);
      tile.append(summary, detail);
      grid.append(tile);
      controls.push({ index, toggle, tile });
    });

    finish.addEventListener("click", async () => {
      if (selected.size < minFlowers) return;
      const chosen = Array.from(selected, index => flowers[index]);
      finish.disabled = true;
      controls.forEach(({ toggle }) => { toggle.disabled = true; });
      feedback.textContent = "Preparando tu ramo…";
      try {
        await showResult(chosen);
      } catch {
        feedback.textContent = "No se pudo preparar el ramo. Prueba de nuevo.";
        updateSelection();
      }
    });
    footer.append(count, finish);
    card.replaceChildren(heading, node("p", intro), grid, footer, feedback);
    updateSelection();
    if (moveFocus) heading.focus();
  }

  async function showResult(chosen) {
    const placements = positionsBySize[chosen.length];
    const loadFlowers = chosen.map(flower => loadImage("flowers/" + flower.image));
    const [squirrel, ...photos] = await Promise.all([loadImage("squirrel.webp"), ...loadFlowers]);
    const imageRoot = node("div");
    imageRoot.className = "bouquet__image";
    const result = await mountWallpaper(imageRoot, {
      label: greeting + " " + dedication,
      paint: (ctx, dimensions) => paintBouquet(ctx, dimensions, content, squirrel, photos, placements),
    });
    const disconnectNotes = addBouquetNotes(imageRoot, chosen, placements);
    const actions = node("div");
    actions.className = "result-actions";
    const download = action("Descargar PNG");
    const again = action(restart);
    const status = node("p");
    status.className = "feedback";
    status.setAttribute("role", "status");
    let png;
    const getPng = () => png ??= result.toPng().catch(error => {
      png = undefined;
      throw error;
    });
    download.addEventListener("click", async () => {
      download.disabled = true;
      try {
        const image = await getPng();
        if (download.isConnected) downloadPng(image, "un-ramo-de-rachel.png");
      } catch {
        status.textContent = "No se pudo descargar el PNG. Prueba de nuevo.";
      } finally {
        download.disabled = false;
      }
    });
    again.addEventListener("click", () => {
      disconnectNotes();
      start(true);
    });
    actions.append(download, again);
    card.replaceChildren(imageRoot, actions, status);
    imageRoot.tabIndex = -1;
    imageRoot.focus();

    if (simulateMail === true) {
      try {
        const image = await getPng();
        if (!status.isConnected) return;
        await deliver({ experienceId, plannedDate, generatedAt: new Date().toISOString(), image }).send();
        status.textContent = "Envío de prueba simulado.";
      } catch {
        status.textContent = "El envío de prueba falló. Puedes descargar el PNG.";
      }
    }
  }

  showWelcome();
  if (content.music === true) startMusic(container);
}
