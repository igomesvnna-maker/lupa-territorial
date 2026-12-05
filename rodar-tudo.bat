@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Rodando as verificacoes. Pode levar alguns minutos, aguarde...
(
  node -v
  echo ===== TESTES =====
  call npm test
  echo ===== VALIDAR APIS =====
  call npm run validate:apis
  echo ===== SALVAR PLANO B =====
  call npm run collect:fallback
) > resultado.txt 2>&1
echo.
echo Pronto! Envie o arquivo resultado.txt (nesta pasta) para o Claude.
pause
