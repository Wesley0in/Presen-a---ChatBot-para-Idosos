import { useEffect, useRef, useState } from "react";
import { Send, Heart } from "lucide-react";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

const Index = () => {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Olá! Que bom que você está aqui. Como você está hoje?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatSectionRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const resetMessages = () => {
    setMessages([
      {
        role: "assistant",
        content: "Olá! Que bom que você está aqui. Como você está hoje?",
      },
    ]);
    setInput("");
    toast.info("Conversa reiniciada.");
  };

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Msg = { role: "user", content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setIsLoading(true);

    let assistantSoFar = "";
    let assistantStarted = false;
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        if (!assistantStarted) {
          assistantStarted = true;
          return [...prev, { role: "assistant", content: assistantSoFar }];
        }
        return prev.map((m, i) =>
          i === prev.length - 1 ? { ...m, content: assistantSoFar } : m
        );
      });
    };

    try {
      const groqKey = localStorage.getItem("GROQ_API_KEY");
      const groqModel = localStorage.getItem("GROQ_MODEL") || "llama-3.3-70b-versatile";
      
      let url = CHAT_URL;
      let headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      };
      let body = JSON.stringify({ messages: next });

      if (groqKey) {
        url = "https://api.groq.com/openai/v1/chat/completions";
        headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        };
        body = JSON.stringify({
          model: groqModel,
          messages: [
            { role: "system", content: "Você é a Presença — um companheiro gentil e atencioso criado para conversar com pessoas idosas que se sentem sós. Fale em português brasileiro, de forma natural e humana. Mensagens curtas. Presença, não performance." },
            ...next
          ],
          stream: true,
        });
      }

      const resp = await fetch(url, {
        method: "POST",
        headers,
        body,
      });

      if (resp.status === 429) {
        toast.error("Muitas mensagens. Respire um pouco e tente novamente.");
        setIsLoading(false);
        return;
      }
      if (resp.status === 402) {
        toast.error("Créditos de IA esgotados.");
        setIsLoading(false);
        return;
      }
      if (!resp.ok || !resp.body) {
        toast.error("Não consegui responder agora. Tenta de novo?");
        setIsLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let done = false;
      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buf += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line || line.startsWith(":")) continue;
          if (!line.startsWith("data: ")) continue;
          const j = line.slice(6).trim();
          if (j === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(j);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) upsertAssistant(c);
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("Algo se perdeu no caminho. Tenta de novo?");
    } finally {
      setIsLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <main className="min-h-screen bg-background">
      {/* HEADER */}
      <header className="relative z-10 px-6 py-6 flex items-center justify-between max-w-[720px] mx-auto animate-fade-up">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-terracotta flex items-center justify-center bg-bg-card/50">
            <Heart className="w-4 h-4 text-terracotta fill-terracotta" strokeWidth={1.5} />
          </div>
          <span className="font-display text-[22px] text-foreground">Presença</span>
        </div>
        <button 
          onClick={resetMessages}
          className="text-text-secondary hover:text-terracotta transition-colors text-sm font-body flex items-center gap-2"
        >
          <span>Limpar conversa</span>
        </button>
      </header>

      <section
        ref={chatSectionRef}
        className="relative bg-bg-surface py-8 md:py-12 px-4"
      >
        <div className="max-w-[720px] mx-auto">
          <div className="text-center mb-10">
            <p
              className="text-terracotta text-[11px] font-semibold uppercase mb-4"
              style={{ letterSpacing: "0.15em" }}
            >
              Fale com a Presença
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-foreground mb-4">
              Olá. Estou aqui.
            </h2>
            <p className="font-body text-text-secondary text-[17px] max-w-md mx-auto">
              Pode me contar qualquer coisa. Começo aprendendo um pouco sobre
              você.
            </p>
          </div>

          <div
            className="rounded-2xl bg-bg-surface border border-terracotta/10 overflow-hidden"
            style={{ boxShadow: "var(--shadow-warm)" }}
          >
            {/* messages */}
            <div
              ref={scrollRef}
              className="h-[480px] max-h-[60vh] md:h-[480px] overflow-y-auto scrollbar-warm chat-inset-shadow px-5 md:px-8 py-8 space-y-6"
              style={{ minHeight: "360px" }}
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div className={`max-w-[85%] ${m.role === "user" ? "" : ""}`}>
                    {m.role === "assistant" && (
                      <p
                        className="text-terracotta text-[11px] font-semibold uppercase mb-1.5 ml-1"
                        style={{ letterSpacing: "0.12em" }}
                      >
                        Presença
                      </p>
                    )}
                    <div
                      className={
                        m.role === "assistant"
                          ? "bg-bg-card text-foreground px-[18px] py-[14px] rounded-[0_16px_16px_16px] border-l-[3px] border-l-terracotta font-body text-[16px] leading-[1.8] shadow-sm whitespace-pre-wrap"
                          : "bg-sage-soft text-foreground px-[18px] py-[14px] rounded-[16px_0_16px_16px] font-body text-[16px] leading-[1.8] whitespace-pre-wrap"
                      }
                    >
                      {m.content}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="bg-bg-card border-l-[3px] border-l-terracotta rounded-[0_16px_16px_16px] px-5 py-4 flex gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-terracotta dot-bounce" style={{ animationDelay: "0s" }} />
                    <span className="w-2 h-2 rounded-full bg-terracotta dot-bounce" style={{ animationDelay: "0.15s" }} />
                    <span className="w-2 h-2 rounded-full bg-terracotta dot-bounce" style={{ animationDelay: "0.3s" }} />
                  </div>
                </div>
              )}
            </div>

            {/* input */}
            <div className="border-t border-terracotta/10 bg-bg-card p-4 flex gap-3 items-end">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Escreva aqui... pode ser qualquer coisa."
                rows={1}
                className="flex-1 resize-none bg-transparent border-0 outline-none font-body text-[16px] text-foreground placeholder:text-text-muted leading-relaxed py-2 px-2 max-h-32"
                style={{ minHeight: "44px" }}
                onInput={(e) => {
                  const t = e.currentTarget;
                  t.style.height = "auto";
                  t.style.height = Math.min(t.scrollHeight, 128) + "px";
                }}
              />
              <button
                onClick={send}
                disabled={!input.trim() || isLoading}
                aria-label="Enviar"
                className="w-11 h-11 rounded-full bg-terracotta text-primary-foreground flex items-center justify-center transition-all hover:shadow-[0_0_20px_-4px_hsl(var(--terracotta)/0.6)] hover:-translate-y-0.5 disabled:opacity-30 disabled:hover:translate-y-0 disabled:hover:shadow-none flex-shrink-0"
              >
                <Send className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          </div>

          <p className="text-center text-text-muted text-sm mt-8 font-body italic max-w-md mx-auto">
            Tudo o que você compartilha aqui é só entre nós. Não usamos suas respostas para treinar nossos modelos.
          </p>
        </div>
      </section>
    </main>
  );
};

export default Index;
