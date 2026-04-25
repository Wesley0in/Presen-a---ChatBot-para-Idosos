import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, Trash2, Key } from "lucide-react";
import { toast } from "sonner";

const Admin = () => {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("llama-3.3-70b-versatile");

  useEffect(() => {
    const savedKey = localStorage.getItem("GROQ_API_KEY");
    const savedModel = localStorage.getItem("GROQ_MODEL");
    if (savedKey) setApiKey(savedKey);
    if (savedModel) setModel(savedModel);
  }, []);

  const save = () => {
    if (!apiKey.trim()) {
      toast.error("Por favor, insira uma chave de API");
      return;
    }
    localStorage.setItem("GROQ_API_KEY", apiKey.trim());
    localStorage.setItem("GROQ_MODEL", model);
    toast.success("Configurações salvas com sucesso!");
  };

  const remove = () => {
    localStorage.removeItem("GROQ_API_KEY");
    localStorage.removeItem("GROQ_MODEL");
    setApiKey("");
    toast.info("Configurações removidas");
  };

  return (
    <main className="min-h-screen bg-background grain p-6 md:p-12">
      <div className="max-w-2xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-text-secondary hover:text-terracotta transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para o Início</span>
        </Link>

        <div className="bg-bg-card rounded-3xl border border-terracotta/10 p-8 md:p-12 shadow-warm">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-terracotta/10 flex items-center justify-center">
              <Key className="w-6 h-6 text-terracotta" />
            </div>
            <div>
              <h1 className="font-display text-3xl text-foreground">Configurações Admin</h1>
              <p className="text-text-secondary">Configure sua própria inteligência artificial</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground ml-1">
                Groq API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="gsk_..."
                className="w-full px-4 py-3 rounded-xl bg-background border border-terracotta/20 focus:border-terracotta outline-none transition-all font-mono text-sm"
              />
              <p className="text-[12px] text-text-muted ml-1">
                Sua chave será salva apenas no seu navegador (LocalStorage).
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground ml-1">
                Modelo
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-background border border-terracotta/20 focus:border-terracotta outline-none transition-all"
              >
                <option value="llama-3.3-70b-versatile">Llama 3.3 70B (Versatile)</option>
                <option value="llama-3.1-8b-instant">Llama 3.1 8B (Instant)</option>
                <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                <option value="gemma2-9b-it">Gemma 2 9B</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                onClick={save}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-terracotta text-primary-foreground font-semibold hover:shadow-lg transition-all active:scale-[0.98]"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações</span>
              </button>
              
              {localStorage.getItem("GROQ_API_KEY") && (
                <button
                  onClick={remove}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sage-soft text-foreground font-semibold hover:bg-red-50 hover:text-red-600 transition-all active:scale-[0.98]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remover Chave</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-12 p-4 rounded-2xl bg-terracotta/5 border border-terracotta/10">
            <h3 className="text-sm font-bold text-terracotta mb-2 uppercase tracking-wider">Como funciona?</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              Ao configurar uma chave da Groq, o chat passará a usar a infraestrutura da Groq diretamente do seu navegador. 
              Isso permite que você use modelos mais rápidos e potentes sem depender de créditos do servidor.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Admin;
