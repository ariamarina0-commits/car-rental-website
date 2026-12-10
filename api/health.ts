export default {
  fetch(): Response {
    return Response.json({
      status: "ok",
      service: "Caring API",
    });
  },
};
