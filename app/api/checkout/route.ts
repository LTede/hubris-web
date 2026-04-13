import Stripe from "stripe";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY not configured");
  return new Stripe(key);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { tier, task, output } = body as {
    tier: "report" | "enhance";
    task: string;
    output: string;
  };

  const prices: Record<string, { amount: number; name: string }> = {
    report: { amount: 100, name: "Hubris Report — detailed issues, gaps & suggestions" },
    enhance: { amount: 500, name: "Hubris Enhance — verification + real data + rewrite" },
  };

  const selected = prices[tier];
  if (!selected) {
    return Response.json({ error: "Invalid tier" }, { status: 400 });
  }

  const origin = request.headers.get("origin") || "http://localhost:3000";

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: selected.name },
            unit_amount: selected.amount,
          },
          quantity: 1,
        },
      ],
      metadata: { tier, task: task.substring(0, 500), output: output.substring(0, 500) },
      success_url: `${origin}/?paid=${tier}`,
      cancel_url: `${origin}/?cancelled=true`,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    return Response.json(
      { error: `Stripe error: ${err instanceof Error ? err.message : err}` },
      { status: 500 }
    );
  }
}
