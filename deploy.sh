#!/bin/bash

# Bash Script de Implantação do GDG Tech Day - São Paulo (Mac Version)
# -----------------------------------------------------------

clear
echo -e "\033[0;36m🌟 Bem-vindo ao Script de Implantação do GDG Co-Lab SP! 🌟\033[0m"
echo "----------------------------------------------------"

# 1. Verificação de Dependências e Login
echo -e "\033[0;90m🔍 Verificando ferramentas e autenticação...\033[0m"

if ! command -v gcloud &> /dev/null || ! command -v firebase &> /dev/null; then
    echo -e "\033[0;31m❌ ERRO: Ferramentas (gcloud ou firebase) não encontradas.\033[0m"
    exit 1
fi

echo -e "\033[0;33m👤 Autenticando no Google Cloud...\033[0m"
gcloud auth login

echo -e "\033[0;33m🔥 Autenticando no Firebase...\033[0m"
if ! firebase login --list | grep -q "✔"; then
    firebase login
fi

# 2. Seleção do Projeto
echo ""
read -p "🆔 Digite o ID do seu Projeto Google Cloud: " PROJECT_ID

if [ -z "$PROJECT_ID" ]; then
    echo -e "\033[0;31m❌ ERRO: O ID do projeto não pode estar vazio.\033[0m"
    exit 1
fi

gcloud config set project $PROJECT_ID

echo -e "\033[0;90m⚙️  Habilitando APIs necessárias...\033[0m"
gcloud services enable \
    run.googleapis.com \
    cloudbuild.googleapis.com \
    artifactregistry.googleapis.com \
    firebase.googleapis.com \
    firebasehosting.googleapis.com --quiet

SERVICE_NAME="bwai-sp-site"
REGION="southamerica-east1"

# 3. Implantação no Cloud Run
echo -e "\033[0;36m☁️  Implantando backend no Cloud Run...\033[0m"
gcloud run deploy $SERVICE_NAME \
    --source . \
    --region $REGION \
    --allow-unauthenticated \
    --project $PROJECT_ID --quiet

# 4. Finalização do Firebase Hosting
echo -e "\033[0;33m🔥 Configurando Firebase Hosting...\033[0m"

if ! firebase projects:list | grep -q "$PROJECT_ID"; then
    echo -e "\033[0;90m🛠️ Ativando recursos do Firebase...\033[0m"
    firebase projects:addfirebase $PROJECT_ID --non-interactive
    
    if [ $? -ne 0 ]; then
        echo ""
        echo -e "\033[1;37;41m⚖️  PASSO OBRIGATÓRIO: Aceite de Termos\033[0m"
        echo "----------------------------------------------------"
        echo "O Google exige que você aceite os Termos de Serviço manualmente no primeiro uso."
        echo "1. Acesse: https://console.firebase.google.com/?project=$PROJECT_ID"
        echo "2. Clique no botão 'Adicionar Firebase' (ou 'Link Project')."
        echo "3. Siga as confirmações (pode clicar em 'Continuar' em tudo)."
        echo "----------------------------------------------------"
        read -p "🚀 Após ver o Painel do Firebase no navegador, pressione [Enter] aqui para continuar..."
        
        echo "🔄 Re-sincronizando com o Firebase..."
        firebase projects:addfirebase $PROJECT_ID --non-interactive
    fi
fi

# Configura arquivos locais
echo -e "\033[0;90m📝 Gerando arquivos de configuração...\033[0m"
echo "{ \"projects\": { \"default\": \"$PROJECT_ID\" } }" > .firebaserc

cat <<EOF > firebase.json
{
  "hosting": {
    "public": "dist",
    "rewrites": [
      {
        "source": "**",
        "run": {
          "serviceId": "$SERVICE_NAME",
          "region": "$REGION"
        }
      }
    ]
  }
}
EOF

echo -e "\033[0;33m🚀 Publicando site live...\033[0m"
firebase deploy --only hosting --project $PROJECT_ID --quiet

echo ""
echo "----------------------------------------------------"
echo -e "\033[0;32m✨ WORKSHOP CONCLUÍDO COM SUCESSO! ✨\033[0m"
echo -e "\033[0;32m🌐 URL DO SEU SITE: https://$PROJECT_ID.web.app\033[0m"
echo "----------------------------------------------------"
echo "📚 Documentação: https://cloud.google.com/run"
echo "----------------------------------------------------"
