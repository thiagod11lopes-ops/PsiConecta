#Requires -Version 5.1
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "=== PsiConecta — Setup Ollama ===" -ForegroundColor Cyan
Write-Host ""

$projectRoot = Split-Path $PSScriptRoot -Parent
$envOllama = Join-Path $projectRoot ".env.ollama"
$envDest = Join-Path $projectRoot ".env"

# 1. Verificar Ollama
$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if (-not $ollama) {
  Write-Host "Ollama nao encontrado." -ForegroundColor Yellow
  Write-Host ""
  Write-Host "Instale em: https://ollama.com/download" -ForegroundColor White
  Write-Host "Depois de instalar, feche e reabra o terminal e rode:" -ForegroundColor White
  Write-Host "  npm run setup:ollama" -ForegroundColor Green
  Write-Host ""
  Start-Process "https://ollama.com/download"
  exit 1
}

Write-Host "[OK] Ollama encontrado: $($ollama.Source)" -ForegroundColor Green

# 2. Baixar modelos
$models = @("llama3.2", "nomic-embed-text")
foreach ($model in $models) {
  Write-Host ""
  Write-Host "Baixando modelo: $model ..." -ForegroundColor Cyan
  ollama pull $model
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Falha ao baixar $model" -ForegroundColor Red
    exit 1
  }
}

# 3. Copiar .env
if (-not (Test-Path $envDest)) {
  Copy-Item $envOllama $envDest
  Write-Host ""
  Write-Host "[OK] Arquivo .env criado a partir de .env.ollama" -ForegroundColor Green
} else {
  Write-Host ""
  Write-Host "[INFO] .env ja existe — nao foi sobrescrito." -ForegroundColor Yellow
  Write-Host "       Para usar Ollama: npm run env:ollama" -ForegroundColor Yellow
}

# 4. Listar modelos
Write-Host ""
Write-Host "Modelos instalados:" -ForegroundColor Cyan
ollama list

Write-Host ""
Write-Host "=== Setup concluido ===" -ForegroundColor Green
Write-Host "Inicie o sistema com:" -ForegroundColor White
Write-Host "  npm run dev:all" -ForegroundColor Green
Write-Host ""
