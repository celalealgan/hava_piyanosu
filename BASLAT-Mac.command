#!/bin/bash
cd "$(dirname "$0")"
echo "Hava Piyanosu calisiyor. Bu pencereyi KAPATMAYIN."
(sleep 1.5; open -a "Google Chrome" "http://localhost:8083/" 2>/dev/null || open "http://localhost:8083/") &
python3 sunucu.py
