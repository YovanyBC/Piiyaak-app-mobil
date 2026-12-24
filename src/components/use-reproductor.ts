import { useEffect, useRef, useState } from "react";
import { createAudioPlayer } from "../audio-player";

/** Reproduce una URL a la vez; `sonando` dice cuál está sonando. */
export function useReproductor() {
  const player = useRef(createAudioPlayer());
  const [sonando, setSonando] = useState<string | null>(null);

  useEffect(() => {
    const p = player.current;
    return () => {
      void p.unload();
    };
  }, []);

  const tocar = async (url: string | null | undefined) => {
    if (!url) return;
    try {
      await player.current.unload();
      setSonando(url);
      await player.current.load(url, () => setSonando(null));
      await player.current.play();
    } catch {
      setSonando(null);
    }
  };

  const parar = async () => {
    await player.current.unload().catch(() => undefined);
    setSonando(null);
  };

  return { tocar, parar, sonando };
}
