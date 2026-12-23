// Runs the shared demo Community API on its own: npm run api  (port 3300).
// Usually not needed: the leader dashboard's dev server already serves it
// at http://localhost:3200/api.
import http from "node:http";
import { communityApi } from "./communityApi.js";

const port = Number(process.env.PORT || 3300);
const handler = communityApi();
http
  .createServer((req, res) =>
    handler(req, res, () => {
      res.statusCode = 404;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Not found" }));
    })
  )
  .listen(port, () => console.log(`Community API on http://localhost:${port}/api`));
