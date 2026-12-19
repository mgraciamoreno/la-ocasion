import { openContent } from "./content-crypto.js";

/** Request the shared password and pass the unlocked data to the experience. */
export function renderAccess(root, { experienceId, ciphertextUrl, onOpen, heading = "Una sorpresa para ti, Rachel" }) {
  root.innerHTML = `<form class="letter access">
    <h1 class="letter__message"></h1>
    <label for="password">Contraseña</label>
    <input id="password" type="password" autocomplete="current-password" required>
    <button type="submit">Abrir la carta</button>
    <p class="feedback" aria-live="polite"></p>
  </form>`;

  const form = root.querySelector("form");
  form.querySelector("h1").textContent = heading;
  const input = form.querySelector("input");
  const submit = form.querySelector("button");
  const status = form.querySelector(".feedback");

  form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    const password = input.value;
    input.value = "";
    status.textContent = "Abriendo la carta…";

    let envelope;
    try {
      const response = await fetch(ciphertextUrl, { cache: "no-cache" });
      if (!response.ok) throw new Error("Missing content");
      envelope = await response.json();
    } catch {
      status.textContent = "La carta no se ha podido cargar. Prueba de nuevo.";
      submit.disabled = false;
      return;
    }

    let content;
    try {
      content = await openContent(envelope, password, experienceId);
    } catch {
      status.textContent = "No se ha podido abrir la carta. Revisa la contraseña.";
      submit.disabled = false;
      input.focus();
      return;
    }

    try {
      if (form.isConnected) await onOpen(content, () => form.isConnected);
    } catch {
      status.textContent = "La sorpresa no se ha podido cargar. Prueba de nuevo.";
      submit.disabled = false;
    }
  });
}
