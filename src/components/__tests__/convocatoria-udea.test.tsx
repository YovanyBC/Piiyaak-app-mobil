import { jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { VentanaConvocatoria, _reiniciarConvocatoria } from "../convocatoria-udea";

jest.mock("lucide-react-native", () => ({ X: () => null }));

const almacen = () => {
  const m = new Map<string, string>();
  return { getKV: jest.fn(async (k: string) => m.get(k) ?? null), setKV: jest.fn(async (k: string, v: string) => void m.set(k, v)) };
};
const esperar = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
};
const TITULO = "Aprende Nasa Yuwe en la Universidad de Antioquia";

describe("VentanaConvocatoria", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    _reiniciarConvocatoria();
  });
  afterEach(() => jest.useRealTimers());

  it("sale una vez, se cierra con la X y no vuelve al abrir la app de nuevo", async () => {
    const kv = almacen();
    const r = render(<VentanaConvocatoria kv={kv} activa />);
    await esperar();
    expect(screen.getByText(TITULO)).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Cerrar"));
    expect(screen.queryByText(TITULO)).toBeNull();
    r.unmount();
    _reiniciarConvocatoria();
    render(<VentanaConvocatoria kv={kv} activa />);
    await esperar();
    expect(screen.queryByText(TITULO)).toBeNull();
  });

  it("no interrumpe mientras carga o se busca", async () => {
    render(<VentanaConvocatoria kv={almacen()} activa={false} />);
    await esperar();
    expect(screen.queryByText(TITULO)).toBeNull();
  });
});
