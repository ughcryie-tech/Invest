"use client";
export default function GlobalError({ error }: { error: Error }) {
  return (
    <html lang="en"><body style={{ background: "#0a0d12", color: "#e7ebf1", fontFamily: "system-ui", padding: 32 }}>
      <h1>Morningstar could not start</h1>
      <p>{error.message}</p>
    </body></html>
  );
}
