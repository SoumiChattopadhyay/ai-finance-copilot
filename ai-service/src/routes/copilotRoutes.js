const express = require("express");
const router = express.Router();
const { handleCopilotQuery } = require("../controllers/copilotController");

router.post("/", handleCopilotQuery);

module.exports = router;
