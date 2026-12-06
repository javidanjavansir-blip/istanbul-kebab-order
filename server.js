const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8080;
const MAX_TOKEN = process.env.MAX_TOKEN;
const MAX_CHAT_ID = process.env.MAX_CHAT_ID;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    const file = path.join(__dirname, "index.html");
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      return res.end("index.html tapılmadı");
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(fs.readFileSync(file));
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (req.method === "POST" && req.url === "/api/order") {
    if (!MAX_TOKEN || !MAX_CHAT_ID) {
      res.writeHead(500, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        error: "MAX_TOKEN və ya MAX_CHAT_ID dəyişəni çatışmır"
      }));
    }

    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 100000) throw new Error("Sifariş çox böyükdür");
      }

      const order = JSON.parse(body);
      const message = typeof order.text === "string"
        ? order.text
        : JSON.stringify(order, null, 2);

      const response = await fetch(
        "https://platform-api2.max.ru/messages?chat_id=" +
        encodeURIComponent(MAX_CHAT_ID),
        {
          method: "POST",
          headers: {
            "Authorization": MAX_TOKEN,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ text: "🍽 YENİ SİFARİŞ\n\n" + message })
        }
      );

      const result = await response.text();

      if (!response.ok) {
        console.error("MAX API xətası:", response.status, result);
        res.writeHead(502, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "MAX mesajı göndərmədi" }));
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    } catch (error) {
      console.error("Sifariş xətası:", error.message);
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: "Sifariş emal olunmadı" }));
    }
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("СТАМБУЛ KEBAB server started on port " + PORT);
});
