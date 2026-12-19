// Generates /llms.txt (llmstxt.org index of the Escurel documentation).
import { pages } from "../llms";

export async function GET() {
  return new Response(await pages("index"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
