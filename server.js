const http = require("http");

const PORT = 3000;

const server = http.createServer(async (req, res) => {
  // Search products
  if (req.url.startsWith("/api/search")) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const query = url.searchParams.get("query") || "";

    try {
      const apiUrl =
        `https://world.openfoodfacts.org/cgi/search.pl` +
        `?search_terms=${encodeURIComponent(query)}` +
        `&search_simple=1` +
        `&action=process` +
        `&json=1` +
        `&page_size=100`;

      const response = await fetch(apiUrl);
      const data = await response.json();

      res.writeHead(200, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      });

      res.end(JSON.stringify(data));
    } catch (error) {
      res.writeHead(500, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      });

      res.end(JSON.stringify({
        error: "Product search failed"
      }));
    }

    return;
  }

  res.writeHead(404, {
    "Content-Type": "text/plain"
  });

  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});