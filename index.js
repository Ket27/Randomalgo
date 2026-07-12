const express = require("express");
const cors = require("cors");
const passport = require("passport");
const cookieParser = require("cookie-parser");
const config = require("./config");
const dotenv = require("dotenv");
const { userRouter, mountGoogleRoutes } = require("./routes/auth");
const { requireAuth } = require("./middleware/requireAuth");
const authService = require("./services/authService");
const quesRouter = require("./routes/ques");

const app = express();
dotenv.config();
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));
app.use(passport.initialize());

const PORT = process.env.PORT || 3000;

const publicBaseUrl =
  process.env.APP_BASE_URL?.replace(/\/$/, "") || `http://localhost:${PORT}`;

if (config.googleEnabled) {
  mountGoogleRoutes(userRouter, publicBaseUrl);
} else {
  console.warn(
    "[auth] Google OAuth disabled: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable /auth/google"
  );
}

app.use("/auth", userRouter);
app.use("/me", userRouter);
app.use("/api/ques", quesRouter)

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
