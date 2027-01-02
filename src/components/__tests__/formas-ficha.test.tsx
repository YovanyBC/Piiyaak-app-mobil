import { jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ router: { push: (...a: unknown[]) => mockPush(...a) } }));
jest.mock("lucide-react-native", () => new Proxy({}, { get: () => () => null }));
jest.mock("../../buscar/indice", () => ({ useIndice: () => ({ territorios: { wila: "Kwẽe Zi'j" } }) }));
const mockFormas = jest.fn();
jest.mock("../../contenido-web", () => ({
  clavePieza: (p: { clave: string; persona?: string; texto: string }) => `${p.clave}|${p.persona ?? ""}|${p.texto}`,
  ejemplosDeFicha: jest.fn(),
  formasYConjugaciones: (...a: unknown[]) => mockFormas(...a),
}));
const mockPlayer = { load: jest.fn(async (_u: string, fin?: () => void) => void setTimeout(() => fin?.(), 0)), play: jest.fn(async () => undefined), unload: jest.fn(async () => undefined) };
jest.mock("../../audio-player", () => ({ createAudioPlayer: () => mockPlayer }));

import { agruparTiempos, FormasFicha } from "../ficha-extras";

const DATOS = {
  formas: [],
  territorioId: "wila",
  conjugaciones: [
    { id: "presente", nombre: "Lo hace", formas: [{ forma: "Piiya'th", persona: "yo", significado: "aprendo", piezas: [{ texto: "piiy", clave: "raiz" }, { texto: "a", clave: "vocal" }, { texto: "th", clave: "persona", persona: "1s" }] }] },
    { id: "preguntaQuerer", nombre: "¿Quiere?", formas: [{ forma: "Piiywẽepa'g", persona: "tú", significado: "¿quieres aprender?" }] },
    { id: "futura-nueva", nombre: "Algo nuevo", formas: [{ forma: "X", persona: null, significado: "x" }] },
  ],
  piezas: { "raiz||piiy": { nombre: "raíz", morfemaId: null, fichaId: null, audio: "https://x/1.ogg" }, "persona|1s|th": { nombre: "yo", morfemaId: "m", fichaId: "f-th", audio: "https://x/2.ogg" } },
  agente: { id: "est", forma: "Piiynas", spanish: "Estudiante" },
  vieneDe: null,
  nombre: [],
  partes: null,
};
const montar = async () => {
  mockFormas.mockImplementation(async () => DATOS);
  render(<FormasFicha kv={{} as never} fichaId="p" verForma={(t) => t} abierta />);
  await act(async () => {
    await Promise.resolve();
  });
};

describe("FormasFicha", () => {
  beforeEach(() => jest.clearAllMocks());

  it("una forma se abre parte por parte; la pieza con ficha lleva a ella", async () => {
    await montar();
    expect(screen.queryByText("raíz")).toBeNull();
    fireEvent.press(screen.getByText("Piiya'th"));
    expect(screen.getByText("raíz")).toBeTruthy();
    fireEvent.press(screen.getByText("th"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/ficha/[id]", params: { id: "f-th" } });
  });

  it("suena parte por parte, en orden", async () => {
    await montar();
    fireEvent.press(screen.getByText("Piiya'th"));
    await act(async () => {
      fireEvent.press(screen.getByText("Escuchar parte por parte"));
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(mockPlayer.load.mock.calls.map((c) => c[0])).toEqual(["https://x/1.ogg", "https://x/2.ogg"]);
    expect(screen.getByText("Escuchar parte por parte")).toBeTruthy();
  });

  it("se cambia de decir a preguntar, y enlaza con «el que lo hace»", async () => {
    await montar();
    fireEvent.press(screen.getByText("Preguntar"));
    expect(screen.getByText("¿quieres aprender?")).toBeTruthy();
    fireEvent.press(screen.getByText(/El que lo hace/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/ficha/[id]", params: { id: "est" } });
  });

  it("un tiempo que la app no conoce no se pierde", () => {
    expect(agruparTiempos(DATOS.conjugaciones).at(-1)).toMatchObject({ id: "otras", grupos: [{ id: "futura-nueva" }] });
  });
});
