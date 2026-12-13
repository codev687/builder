
import { Router } from "express";
import {
  isFinalResponse
} from "@google/adk";
import { createUserContent } from "@google/genai";
import { randomUUID } from "node:crypto";

import { createCodingAgent } from "../agents/coding-agent.js";

const router = Router();

const USER_ID = "local-studio-user";

type ChatSession = {
  projectId: string;
  runner: ReturnType<typeof createCodingAgent>;
  sessionId: string;
};

const sessions = new Map<string, ChatSession>();

router.post("/", async (req, res) => {
  try {
    const {
      message,
      projectId,
      sessionId: requestedSessionId
    } = req.body as {
      message?: string;
      projectId?: string;
      sessionId?: string;
    };

    if (
      typeof message !== "string" ||
      message.trim().length === 0 ||
      message.length > 20000
    ) {
      res.status(400).json({
        error: "Enter a message between 1 and 20,000 characters."
      });
      return;
    }

    if (
      typeof projectId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,60}$/.test(projectId)
    ) {
      res.status(400).json({
        error: "A valid project ID is required."
      });
      return;
    }

    let activeSession: ChatSession | undefined;

    if (requestedSessionId) {
      activeSession = sessions.get(requestedSessionId);

      if (activeSession && activeSession.projectId !== projectId) {
        res.status(400).json({
          error: "This conversation belongs to another project."
        });
        return;
      }
    }

    if (!activeSession) {
      const newSessionId = randomUUID();
      const runner = createCodingAgent(projectId);

      await runner.sessionService.createSession({
        appName: runner.appName,
        userId: USER_ID,
        sessionId: newSessionId
      });

      activeSession = {
        projectId,
        runner,
        sessionId: newSessionId
      };

      sessions.set(newSessionId, activeSession);
    }

    let answer = "";

    for await (const event of activeSession.runner.runAsync({
      userId: USER_ID,
      sessionId: activeSession.sessionId,
      newMessage: createUserContent(message.trim())
    })) {
      if (isFinalResponse(event) && event.content?.parts) {
        answer = event.content.parts
          .map((part) => {
            if ("text" in part && typeof part.text === "string") {
              return part.text;
            }

            return "";
          })
          .filter(Boolean)
          .join("\n");
      }
    }

    res.json({
      success: true,
      projectId,
      sessionId: activeSession.sessionId,
      response: answer || "The agent completed the request without a text response."
    });
  } catch (error) {
    console.error("Chat API error:", error);

    res.status(500).json({
      error: error instanceof Error
        ? error.message
        : "An unexpected server error occurred."
    });
  }
});

export default router;
