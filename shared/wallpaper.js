/** Render the supplied composition once, then use that same canvas for the PNG. */
export async function mountWallpaper(root, model) {
  const { width = 1440, height = 2560, paint, spots = [] } = model;
  const figure = document.createElement("figure");
  figure.className = "wallpaper";
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", model.label);
  await paint(canvas.getContext("2d"), { width, height });
  figure.append(canvas);

  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby", "wallpaper-detail-title");
  const title = document.createElement("h2");
  title.id = "wallpaper-detail-title";
  const detail = document.createElement("p");
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Cerrar";
  close.addEventListener("click", () => dialog.close());
  dialog.append(title, detail, close);

  for (const spot of spots) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wallpaper__spot";
    button.textContent = spot.marker ?? "✦";
    button.setAttribute("aria-label", spot.title);
    button.style.left = spot.x + "%";
    button.style.top = spot.y + "%";
    button.addEventListener("click", () => {
      title.textContent = spot.title;
      detail.textContent = spot.text;
      dialog.showModal();
    });
    figure.append(button);
  }

  root.replaceChildren(figure, dialog);
  return {
    toPng: () => new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("No se pudo exportar la imagen")), "image/png");
    }),
  };
}

/** Download a PNG already exported from the visible composition. */
export function downloadPng(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
