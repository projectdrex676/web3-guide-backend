import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());

let cachedData = null;
let lastFetchTime = 0;
const CACHE_DURATION = (parseInt(process.env.CACHE_DURATION_MINUTES) || 5) * 60 * 1000;

app.get("/api/ticker", async (req, res) => {
  const now = Date.now();

  // if data was fetched recently, return from cache
  if (cachedData && now - lastFetchTime < CACHE_DURATION) {
    console.log("✅ Serving from cache");
    return res.json(cachedData);
  }

  try {
    console.log("🔄 Fetching new data from CoinMarketCap...");

    const response = await fetch(
      "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?limit=25&convert=USD",
      {
        headers: {
          "X-CMC_PRO_API_KEY": process.env.CMC_API_KEY,
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (data.data && Array.isArray(data.data)) {
      cachedData = data; // store response
      lastFetchTime = now; // update timestamp
      console.log("✅ Cached new data");
      return res.json(data);
    } else {
      throw new Error("Invalid data format");
    }
  } catch (err) {
    console.error("❌ Error fetching CoinMarketCap data:", err);
    // fallback to last known cache if available
    if (cachedData) {
      console.log("⚠️ Returning old cached data due to error");
      return res.json(cachedData);
    }
    res.status(500).json({ error: "Failed to fetch CoinMarketCap data" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Proxy running on port ${PORT}`));
