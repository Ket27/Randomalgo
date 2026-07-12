const express = require("express");
const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const authService = require("../services/authService");
const config = require("../config");
const {
  postSignUp,
  loginUser,
  getUser,
  logoutUser,
} = require("../controllers/authController");
const { requireAuth } = require("../middleware/requireAuth");

const userRouter = express.Router();

userRouter
  .route("/signup")
  .post(postSignUp);

userRouter
  .route("/login")
  .post(loginUser);

userRouter
  .route("/logout")
  .post(logoutUser);

userRouter
  .route("/")
  .get(requireAuth, getUser)

function mountGoogleRoutes(parentRouter, appBaseUrl) {
  const callbackURL = `${appBaseUrl.replace(/\/$/, "")}/auth/google/callback`;

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const googleSub = profile.id;
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error("Google account has no email"));
          }
          const name = profile.displayName || profile.name?.givenName || null;
          const { user, token } = await authService.upsertGoogleUser({
            googleSub,
            email,
            name,
          });
          done(null, { user, token });
        } catch (e) {
          done(e);
        }
      }
    )
  );

  parentRouter.get(
    "/google",
    passport.authenticate("google", { scope: ["profile", "email"], session: false })
  );

  parentRouter.get("/google/callback", (req, res, next) => {
    passport.authenticate("google", { session: false }, (err, user) => {
      const base = config.clientUrl.replace(/\/$/, "");
      if (err || !user?.token) {
        const msg = encodeURIComponent(err?.message || "oauth_failed");
        return res.redirect(`${base}#error=${msg}`);
      }
      req.oauthUser = user;
      next();
    })(req, res, next);
  }, (req, res) => {
    const base = config.clientUrl.replace(/\/$/, "");
    res.cookie("token", req.oauthUser.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    res.redirect(`${base}#token=${encodeURIComponent(req.oauthUser.token)}`);
  });
}

module.exports = { userRouter, mountGoogleRoutes };
