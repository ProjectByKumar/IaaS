const express = require("express");
const router = express.Router();
const india = require("../data/india_districts.json");

router.get("/states", (req, res) => {
  res.json(Object.keys(india));
});

router.get("/districts/:state", (req, res) => {
  const state = req.params.state;
  res.json(india[state] || []);
});

module.exports = router;
