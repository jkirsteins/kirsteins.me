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
  return Object.values(identity).filter(
    (value) => value && haystack.includes(value.toLowerCase()),
  );
}
