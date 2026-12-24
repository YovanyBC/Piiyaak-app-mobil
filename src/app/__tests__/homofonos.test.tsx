import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { MemoryWordStore } from "../../db/memory-store";
import { makeWord } from "../../test/fixtures/words";
import { mockLucide } from "./_test-utils";

jest.mock("lucide-react-native", () => mockLucide);

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), navigate: jest.fn(), setParams: jest.fn() };
jest.mock("expo-router", () => ({
  __esModule: true,
  Link: ({ children }: { children: ReactNode }) => children,
  Tabs: { Screen: () => null },
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
}));

jest.mock("../../db-context", () => require("../../test/doubles/db-context").dbContextDouble);

import Homofonos from "../homofonos";
import { setDbDouble } from "../../test/doubles/db-context";

jest.setTimeout(30_000);

describe("Se escriben igual (pantalla)", () => {
  beforeEach(async () => {
    const store = new MemoryWordStore();
    await store.upsertWords([
      makeWord({ id: "a", spanish: "Agua", nasaYuwe: "Yu'" }),
      makeWord({ id: "b", spanish: "Río", nasaYuwe: "Yu'" }),
      makeWord({ id: "c", spanish: "Sol", nasaYuwe: "Sek" }),
    ]);
    setDbDouble({ store });
  });

  it("agrupa las palabras que se escriben igual", async () => {
    render(<Homofonos />);
    expect(await screen.findByText("Agua")).toBeTruthy();
    expect(screen.getByText("Río")).toBeTruthy();
    expect(screen.queryByText("Sol")).toBeNull();
  });
});
