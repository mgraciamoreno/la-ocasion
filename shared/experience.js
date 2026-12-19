import { experiences } from "../config/experiences.js";
import { renderAccess } from "./access.js";
import { renderWaitingScreen } from "./waiting-screen.js";

const screen = document.querySelector("[data-experience]");
const experienceId = screen.dataset.experience;
const experience = experiences[experienceId];

function render() {
  if (experience?.state !== "active") {
    renderWaitingScreen(screen);
    return;
  }

  renderAccess(screen, {
    experienceId,
    heading: screen.dataset.accessHeading,
    ciphertextUrl: new URL("content.sealed.json", location.href),
    async onOpen(content, isCurrent) {
      if (!experience.module) throw new Error("Missing experience module");
      const { mount } = await import(new URL(experience.module, location.href));
      if (!isCurrent()) return;

      const stage = document.createElement("section");
      await mount(stage, { content, experienceId, plannedDate: experience.plannedDate });
      if (isCurrent()) screen.replaceChildren(stage);
    },
  });
}

render();
window.addEventListener("pageshow", event => {
  if (event.persisted) render();
});
