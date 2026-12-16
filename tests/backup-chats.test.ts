import { describe, expect, it } from "vitest";
import {
  backsUpChosenChats,
  chatAddress,
  hasChosenChats,
  isChosenChat,
} from "../src/backup-chats";

describe("the chats chosen for the backup", () => {
  it("know a chat by its address, whatever changes between visits", () => {
    expect(chatAddress("https://chatgpt.com/c/abc-123/?model=x#end")).toBe("chatgpt.com/c/abc-123");
    expect(chatAddress("https://gemini.google.com/u/1/app/f00d")).toBe("gemini.google.com/app/f00d");
    expect(chatAddress("not a url")).toBe("");
  });

  it("find a listed chat by its address, or by its id ending a chosen one", () => {
    const uuid = "0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
    const chosen = { [`chatgpt.com/g/g-p-123/c/${uuid}`]: "In a project" };

    expect(isChosenChat({ id: uuid, url: `https://chatgpt.com/c/${uuid}` }, chosen)).toBe(true);
    expect(isChosenChat({ id: "other-chat-id", url: "https://chatgpt.com/c/other-chat-id" }, chosen)).toBe(false);
    expect(
      isChosenChat({ id: "c_x", url: "https://gemini.google.com/app/f00d" }, { "gemini.google.com/app/f00d": "" }),
    ).toBe(true);
    // A short id isn't matched by the end of an address
    expect(isChosenChat({ id: "123", url: "https://example.com/123" }, { "chatgpt.com/c/123": "" })).toBe(false);
  });

  it("leave out the sites none was chosen on", () => {
    const chosen = { "claude.ai/chat/0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b": "Plan" };

    expect(hasChosenChats("claude", chosen)).toBe(true);
    expect(hasChosenChats("chatgpt", chosen)).toBe(false);
  });

  it("apply only while the backup is on and set to the chosen chats", () => {
    expect(backsUpChosenChats({ enabled: true, chats: "chosen" })).toBe(true);
    expect(backsUpChosenChats({ enabled: false, chats: "chosen" })).toBe(false);
    expect(backsUpChosenChats({ enabled: true, chats: "all" })).toBe(false);
    expect(backsUpChosenChats(undefined)).toBe(false);
  });
});
