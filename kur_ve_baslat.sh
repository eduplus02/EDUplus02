#!/bin/bash
echo "=================================================="
echo "      KURUMUM v1.3.0 - OTOMATIK KURULUM"
echo "=================================================="

if ! command -v node &> /dev/null; then
    echo "[HATA] Node.js kurulu degil! Lutfen https://nodejs.org adresinden kurun."
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "[1/2] Paketler kuruluyor (npm install)..."
    npm install
fi

echo "[2/2] Uygulama baslatiliyor..."
npm run dev -- --open
