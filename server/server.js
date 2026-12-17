import http from "http";
import app from "./src/app.js";
import connectToDB from "./src/config/db.js";
import { initSocket } from "./src/socket/index.js";

const server = http.createServer(app);
initSocket(server);

const PORT = process.env.PORT || 8000;

server.listen(PORT, async () => {
  await connectToDB();
  console.log(`Server is listening on http://localhost:${PORT}`);
});
