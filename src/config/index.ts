import toml from "smol-toml";
import path from "path";
import { Config } from "./config";

export const configFileName = ".workprot.toml";

export async function loadConfig(dirPath: string) {
  const file = Bun.file(path.join(dirPath, configFileName));
  if (await file.exists()) {
    const configRaw = toml.parse(await file.text());
    return Config.fromTomlTable(configRaw);
  } else {
    return Config.default();
  }
}
