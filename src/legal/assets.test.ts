import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASSET_MANIFEST, commercialBlockers } from "./licenses";

const files = readdirSync("public/iq").map((f) => `iq/${f}`);

describe("zasoby a rejestr licencji (V2 T28)", () => {
  it("każdy plik w public/iq jest w manifeście", () => {
    expect(files.filter((f) => !(f in ASSET_MANIFEST))).toEqual([]);
  });
  it("zasób bez potwierdzonych praw jest oznaczony jako blokujący build komercyjny", () => {
    expect(commercialBlockers(["iq/player.glb"])).toEqual(["iq/player.glb"]);
    expect(commercialBlockers(["iq/nieznany.glb"])).toEqual(["iq/nieznany.glb"]);
  });
  // BALLWISE_COMMERCIAL=1 npm run check:assets – pada, dopóki prawa do plików nie zostaną potwierdzone w rejestrze
  it.runIf(process.env.BALLWISE_COMMERCIAL === "1")("build komercyjny: brak zasobów bez potwierdzonych praw", () => {
    expect(commercialBlockers(files)).toEqual([]);
  });
});
