/** Build the waiting screen shared by every experience. */
export function renderWaitingScreen(root) {
  const panel = document.createElement("article");
  panel.className = "letter";

  const art = new Image(380, 210);
  art.src = new URL("../assets/sealed-letter.svg", import.meta.url).href;
  art.alt = "";
  art.className = "letter__art";

  const message = document.createElement("h1");
  message.className = "letter__message";
  message.textContent = "Ten paciencia mi amor, aún no tienes que abrir esta página.";

  const signoff = document.createElement("span");
  signoff.className = "letter__signoff";
  signoff.textContent = "Te amo mi impatient Rachel.";
  message.append(" ", signoff);

  panel.append(art, message);
  root.replaceChildren(panel);
}
