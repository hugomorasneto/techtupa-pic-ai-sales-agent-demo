import { preview } from "./http.js";
const port = Number(process.argv[2] || 4186);
preview.listen(port, "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + port + "/pic-agents/"),
);
