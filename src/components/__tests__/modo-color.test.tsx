import { jest } from "@jest/globals";
import { StyleSheet } from "react-native";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { BotonCopiar } from "../boton-copiar";
import { Button, Chip, ThemedText } from "../ui";
import { elegirModo, iniciarModo } from "../../modo-color";
import { modoActual, theme } from "../../theme";

jest.mock("lucide-react-native", () => ({ Check: () => null, Copy: () => null }));

afterEach(() => act(() => elegirModo("claro")));

describe("modo de color", () => {
  it("los mismos componentes cambian de color y la elección se recuerda", async () => {
    act(() => elegirModo("claro"));
    const { unmount } = render(<ThemedText variant="word">Yat</ThemedText>);
    expect(StyleSheet.flatten(screen.getByText("Yat").props.style).color).toBe("#173f35");
    unmount();
    act(() => elegirModo("oscuro"));
    render(
      <>
        <ThemedText variant="word">Yat</ThemedText>
        <Button title="Escuchar" onPress={() => {}} />
        <Chip label="Todas" selected onPress={() => {}} />
      </>
    );
    expect(StyleSheet.flatten(screen.getByText("Yat").props.style).color).toBe("#e3c073");
    // Los botones siguen verdes con texto blanco: nunca blanco sobre amarillo.
    expect(StyleSheet.flatten(screen.getByText("Escuchar").props.style).color).toBe("#ffffff");
    expect(theme.montana).toBe("#235a4b");
    iniciarModo();
    expect(modoActual()).toBe("oscuro");
  });
});

describe("BotonCopiar", () => {
  it("copia y avisa", async () => {
    render(<BotonCopiar texto="Thẽg" />);
    await userEvent.setup().press(screen.getByRole("button", { name: "Copiar Thẽg" }));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("Thẽg");
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeTruthy();
  });
});
