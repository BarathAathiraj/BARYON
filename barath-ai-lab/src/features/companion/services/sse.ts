/** Minimal Server-Sent Events framing, shared by the browser and the route. */

export type SseFrame = { event: string; data: string };

/**
 * Feed text chunks in; complete frames come out. Tolerates \n and \r\n.
 */
export function createSseParser(onFrame: (frame: SseFrame) => void) {
  let buffer = "";
  const flush = (block: string) => {
    let event = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (!line || line.startsWith(":")) continue;
      const i = line.indexOf(":");
      const field = i === -1 ? line : line.slice(0, i);
      const value = i === -1 ? "" : line.slice(i + 1).replace(/^ /, "");
      if (field === "event") event = value;
      else if (field === "data") data.push(value);
    }
    if (data.length) onFrame({ event, data: data.join("\n") });
  };
  return {
    push(chunk: string) {
      buffer += chunk.replace(/\r\n/g, "\n");
      let i: number;
      while ((i = buffer.indexOf("\n\n")) !== -1) {
        flush(buffer.slice(0, i));
        buffer = buffer.slice(i + 2);
      }
    },
    end() {
      if (buffer.trim()) flush(buffer);
      buffer = "";
    },
  };
}

export function encodeSse(event: string, data: unknown) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}
