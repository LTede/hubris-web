const CHECKPOINT_URL = "https://checkpoint402.itaeui12.workers.dev";
const INTERNAL_SECRET = process.env.INTERNAL_SECRET || "";

export async function POST(request: Request) {
  const body = await request.json();
  const { task, output, mode } = body as {
    task: string;
    output: string;
    mode: "verify" | "enhance";
  };

  if (!task || !output) {
    return Response.json({ error: "task and output are required" }, { status: 400 });
  }

  const endpoint = mode === "enhance" ? "/enhance" : "/verify";
  const payload =
    mode === "enhance"
      ? { task, output, tier: "basic", targetScore: 85 }
      : { task, output, depth: "quick" };

  const res = await fetch(`${CHECKPOINT_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Auth": INTERNAL_SECRET,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return Response.json(
      { error: `Checkpoint402 returned ${res.status}` },
      { status: 502 }
    );
  }

  const data = await res.json();
  return Response.json(data);
}
