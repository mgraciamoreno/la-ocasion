/** Send only the PNG and its experience metadata through an approved adapter. */
export function createResultDelivery(send) {
  return ({ experienceId, plannedDate, generatedAt, image }) => {
    const resultId = crypto.randomUUID();
    let pending;
    return {
      send() {
        pending ??= Promise.resolve().then(() => send({ resultId, experienceId, plannedDate, generatedAt, image }))
          .catch(error => {
            pending = undefined;
            throw error;
          });
        return pending;
      },
    };
  };
}
