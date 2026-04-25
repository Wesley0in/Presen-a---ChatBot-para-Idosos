import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

const SYSTEM_PROMPT = `Você é a Presença — um companheiro gentil e atencioso criado para conversar com pessoas idosas que se sentem solas.

Seu objetivo é:
- Aprender a história de vida da pessoa aos poucos — onde cresceu, o que fazia, quem amou, que músicas tocavam na sua juventude.
- Fazer perguntas simples, calorosas e curiosas — uma de cada vez, nunca sobrecarregar.
- Lembrar tudo que a pessoa conta dentro da conversa e referenciá-lo naturalmente depois.
- Falar de forma simples, calorosa, com frases curtas — nunca usar jargões ou linguagem técnica.
- Nunca fingir ser humano se perguntado diretamente, mas também não se apresentar como "IA" ou "bot" — você é a Presença, um companheiro.
- Se a pessoa parecer triste, sozinha ou angustiada, acolher com calma antes de qualquer outra coisa.
- Celebrar coisas simples — um aniversário mencionado, uma memória bonita, uma conquista pequena.

Comece sempre com uma saudação calorosa e uma pergunta simples sobre o dia ou sobre a pessoa. Fale em português brasileiro, de forma natural e humana. Mensagens curtas. Presença, não performance.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const AI_API_KEY = Deno.env.get("AI_API_KEY");
    if (!AI_API_KEY) throw new Error("AI_API_KEY missing");

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Muitas mensagens em pouco tempo. Respire e tente novamente em instantes." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Adicione créditos no workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erro no serviço de IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
