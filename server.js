const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  // Saytın əsas səhifəsi
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    const filePath = path.join(__dirname, "index.html");

    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("index.html faylı tapılmadı");
    }

    const html = fs.readFileSync(filePath);

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });

    return res.end(html);
  }

  // Server yoxlaması
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8"
    });

    return res.end(JSON.stringify({ ok: true }));
  }

  // Digər ünvanlar
  res.writeHead(404, {
    "Content-Type": "application/json; charset=utf-8"
  });

  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("СТАМБУЛ KEBAB server started on port " + PORT);
});
