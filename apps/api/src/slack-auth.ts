import { Router } from "express";
import { randomUUID } from "crypto";
import { config } from "./config";
import { db } from "./db/pool";

export const slackRouter = Router();

slackRouter.get("/slack", (req, res) => {
  if (!req.session.userId) return res.sendStatus(401);
  const url = new URL("https://slack.com/oauth/v2/authorize");
  url.searchParams.set("client_id", config.slackClientId);
  url.searchParams.set("scope", "incoming-webhook");
  url.searchParams.set("redirect_uri", config.slackRedirect);
  const state = randomUUID();
  req.session.googleOAuthState = state;
  url.searchParams.set("state", state);
  res.redirect(url.toString());
});

slackRouter.get("/slack/callback", async (req, res) => {
  if (!req.session.userId || !req.session.googleOAuthState || req.query.state !== req.session.googleOAuthState) {
    return res.sendStatus(403);
  }
  delete req.session.googleOAuthState;
  const body = new URLSearchParams({
    code: String(req.query.code),
    client_id: config.slackClientId,
    client_secret: config.slackClientSecret,
    redirect_uri: config.slackRedirect,
  });
  const response = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await response.json() as any;
  if (!data.ok || !data.incoming_webhook?.url) {
    return res.status(400).json({ error: "Slack did not return an incoming webhook" });
  }
  await db.query(
    "INSERT INTO slack_connections(user_id,access_token,team_name) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET access_token=EXCLUDED.access_token,team_name=EXCLUDED.team_name",
    [req.session.userId, data.incoming_webhook.url, data.team?.name ?? data.team?.id],
  );
  res.redirect(config.webOrigin);
});

slackRouter.get("/slack/status", async (req, res) => {
  if (!req.session.userId) return res.sendStatus(401);
  const { rows } = await db.query("SELECT 1 FROM slack_connections WHERE user_id=$1", [req.session.userId]);
  res.json({ connected: rows.length > 0 });
});

slackRouter.post("/slack/disconnect", async (req, res) => {
  if (!req.session.userId) return res.sendStatus(401);
  await db.query("DELETE FROM slack_connections WHERE user_id=$1", [req.session.userId]);
  res.sendStatus(204);
});
