import { execFileSync } from "node:child_process";
import os from "node:os";

function gitGlobal(key) {
  try {
    return execFileSync("git", ["config", "--global", key], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

export function personalIdentity() {
  return {
    login: os.userInfo().username,
    home: os.homedir(),
    gitName: gitGlobal("user.name"),
    gitEmail: gitGlobal("user.email"),
  };
}

export function findPersonalText(text, identity) {
  const haystack = text.toLowerCase();
  return Object.values(identity).filter((value) => value && haystack.includes(value.toLowerCase()));
}

// Runs in the page too: it is sent there with collectText.toString(), so it uses nothing outside itself.
export function collectText(root) {
  const attrs = ["placeholder", "title", "alt", "aria-label", "value"];
  const parts = [root.textContent];
  const walk = (scope) => {
    for (const el of scope.querySelectorAll("*")) {
      if (typeof el.value === "string") parts.push(el.value);
      for (const name of attrs) {
        const v = el.getAttribute(name);
        if (v) parts.push(v);
      }
      if (el.shadowRoot) {
        parts.push(el.shadowRoot.textContent);
        walk(el.shadowRoot);
      }
    }
  };
  walk(root);
  return parts.join("\n");
}
