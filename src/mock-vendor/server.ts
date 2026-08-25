import Fastify from "fastify";

const app = Fastify({ logger: true });

function respondByScenario(request: { headers: Record<string, unknown> }, reply: any) {
  const scenario = (request.headers["x-mock-scenario"] as string) ?? "success";
  if (scenario === "500") {
    return reply.code(500).send({ error: "internal error" });
  }
  if (scenario === "400") {
    return reply.code(400).send({ error: "bad request" });
  }
  if (scenario === "timeout") {
    return;
  }
  return reply.code(200).send({ ok: true });
}

app.post("/vendor/ad-platform/register-event", async (request, reply) => {
  return respondByScenario(request, reply);
});

app.put("/vendor/crm/contact-status", async (request, reply) => {
  return respondByScenario(request, reply);
});

const port = 3001;
app.listen({ port }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  console.log(`mock vendor server listening on :${port}`);
});
