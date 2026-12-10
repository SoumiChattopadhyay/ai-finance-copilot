const express = require("express");
const cors = require("cors");
// require("dotenv").config();
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const copilotRoutes = require("./routes/copilotRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "AI Service is running",
  });
});

app.use("/api/copilot", copilotRoutes);

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`AI Service running on port ${PORT}`);
});
