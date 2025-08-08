import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";

const http = httpRouter();

// HTTP routes will be added here as needed
http.route({
  path: "/test",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 200,
    });
  }),
});

export default http;
