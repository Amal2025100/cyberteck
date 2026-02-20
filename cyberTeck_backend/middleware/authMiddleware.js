const jwt = require("jsonwebtoken");
require("dotenv").config();

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  console.log("Auth header:", authHeader);
  console.log("JWT_SECRET:", process.env.JWT_SECRET ? "Set" : "Not set");

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  console.log("Extracted token:", token.substring(0, 20) + "...");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Token decoded successfully:", decoded);
    req.player = decoded;
    next();
  } catch (err) {
    console.log("Token verification error:", err.message);
    return res.status(401).json({ message: "Invalid token" });
  }
};