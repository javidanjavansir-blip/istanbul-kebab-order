const http = require("http");

const PORT = process.env.PORT || 8080;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200);
    return res.end(JSON.stringify({ ok: true }));
  }

  if (req.method !== "POST" || req.url !== "/api/order") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Not found" }));
  }

  try {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100000) {
        res.writeHead(413);
        return res.end(JSON.stringify({ error: "Order too large" }));
      }
    }

    const order = JSON.parse(body);

    if (!order.name || !order.phone || !order.address) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Ad, telefon və ünvan tələb olunur"
      }));
    }

    if (!Array.isArray(order.items) || order.items.length === 0) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Səbət boşdur"
      }));
    }

    const token = process.env.MAX_TOKEN;
    const chatId = process.env.MAX_CHAT_ID;

    if (!token || !chatId) {
      res.writeHead(503);
      return res.end(JSON.stringify({
        error: "MAX bildirişləri hələ qoşulmayıb"
      }));
    }

    const itemsText = order.items.map(item => {
      const name = item.name || item.title || "Məhsul";
      const quantity = Number(item.quantity || item.qty || 1);
      const price = Number(item.price || 0);
      return `${name} × ${quantity} — ${price * quantity} ₽`;
    }).join("\n");

    const total = order.items.reduce((sum, item) => {
      return sum +
        Number(item.price || 0) *
        Number(item.quantity || item.qty || 1);
    }, 0);

    const message = [
      "🛎 YENİ SİFARİŞ — СТАМБУЛ KEBAB",
      "",
      `Филиал: ${order.branch || "Филиал №1 — Минская, 11"}`,
      `Имя: ${order.name}`,
      `Телефон: ${order.phone}`,
      `Адрес: ${order.address}`,
      `Комментарий: ${order.comment || "Нет"}`,
      "",
      "Заказ:",
      itemsText,
      "",
      `Итого по товарам: ${total} ₽`,
      "Доставка: уточняется отдельно"
    ].join("\n");

    const response = await fetch(
      `https://platform-api2.max.ru/messages?chat_id=${encodeURIComponent(chatId)}`,
      {
        method: "POST",
        headers: {
          "Authorization": token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text: message })
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("MAX API error:", response.status, error);
      res.writeHead(502);
      return res.end(JSON.stringify({
        error: "MAX mesajı göndərilə bilmədi"
      }));
    }

    res.writeHead(200);
    return res.end(JSON.stringify({ ok: true }));
  } catch (error) {
    console.error("Order error:", error.message);
    res.writeHead(400);
    return res.end(JSON.stringify({ error: "Sifariş emal edilə bilmədi" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on port ${PORT}`);
});
