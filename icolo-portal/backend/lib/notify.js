import Notification from "../models/Notification.js";

/**
 * Create a notification for a user.
 * Silently skips if there's no recipient or the recipient is the actor.
 */
export async function notify(recipientId, { type = "info", text, link = "", actorId } = {}) {
  try {
    if (!recipientId || !text) return;
    if (actorId && recipientId.toString() === actorId.toString()) return; // don't notify yourself
    await Notification.create({ recipient: recipientId, type, text, link });
  } catch (err) {
    console.error("notify() failed:", err.message);
  }
}
