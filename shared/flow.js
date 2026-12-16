/** Keep interaction data in memory for the lifetime of the mounted experience. */
export function createFlow(initial) {
  let state = structuredClone(initial);
  return {
    read: () => structuredClone(state),
    update: changes => { state = { ...state, ...structuredClone(changes) }; },
    reset: () => { state = structuredClone(initial); },
  };
}
